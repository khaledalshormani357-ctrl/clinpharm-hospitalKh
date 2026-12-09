/**
 * Local PIN authentication — Phase 2 (H1), Model A.
 *
 * The running app previously had NO login at all: the active clinician
 * defaulted silently to the system admin and switching user was one click
 * with no credential. This module is the device-local gate that replaces
 * that: a clinician signs in with a per-user PIN before any clinical UI
 * is reachable.
 *
 * SECURITY NOTE — read before trusting this module:
 * The PIN hash/salt live on the `HospitalUser` record in the
 * `clinpharm_hospital_users_v1` localStorage directory, which is PLAINTEXT
 * localStorage. PBKDF2 (60,000 iterations, SHA-256, per-user random salt)
 * makes the stored hash expensive to brute-force, but anyone with access
 * to the device's stored data can copy the hash and attack it offline.
 * This is therefore a DEVICE-LOCAL GATE (shared-device hygiene + audit
 * attribution), NOT identity proof. Server-side auth with per-author
 * enforcement (owner decision D3) is still pending, and until the live
 * backend exists this model must NOT be trusted as real authentication.
 *
 * Session storage: in-memory + `sessionStorage` ONLY, never localStorage,
 * so closing the tab ends the session. A locked session keeps the
 * in-memory clinical state (lock != sign-out); sign-out wipes local
 * clinical data via `authService.signOut` (Model A flow).
 */

import {
  appendSystemAuditLog,
  getHospitalUsers,
  updateHospitalUser,
} from './usersManager';
import { syncQueue } from './supabase/syncQueue';

/** PIN format: 4–8 digits. */
export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 8;
/** Failed attempts before the account locks. */
export const MAX_FAILED_PIN_ATTEMPTS = 5;
/** Lockout duration after `MAX_FAILED_PIN_ATTEMPTS` failures. */
export const PIN_LOCKOUT_MS = 15 * 60 * 1000;
/** PBKDF2 work factor for PIN hashing. */
export const PBKDF2_ITERATIONS = 60_000;
/** Idle lock: lock the session after this long without interaction. */
export const IDLE_LOCK_MS = 90 * 1000;
/** Idle auto-logout: full Model A sign-out after this long idle. */
export const IDLE_LOGOUT_MS = 8 * 60 * 1000;
/** Forced sign-out at shift end, measured from sign-in. */
export const SHIFT_MAX_MS = 12 * 60 * 60 * 1000;

export interface SessionClinician {
  userId: string;
  nameAr: string;
  nameEn: string;
  role: string;
}

export interface SignInResult {
  ok: boolean;
  reason?: 'no-pin' | 'wrong-pin' | 'locked';
  lockedUntil?: number;
}

export type UnlockResult = Omit<SignInResult, 'reason'> & {
  reason?: 'wrong-pin' | 'locked';
};

const SESSION_STORAGE_KEY = 'clinpharm_local_session_v1';
const AUTH_CHANGED_EVENT = 'clinpharm-local-auth-changed';

interface LocalSession extends SessionClinician {
  signedInAt: number;
  /** True while the session is idle-locked (clinical state preserved). */
  locked: boolean;
}

/** In-memory fallback when `sessionStorage` is unavailable (Node/tests). */
let memorySession: LocalSession | null = null;

function readSession(): LocalSession | null {
  if (typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        memorySession = null;
        return null;
      }
      const parsed = JSON.parse(raw) as LocalSession;
      if (!parsed || typeof parsed.userId !== 'string') return null;
      memorySession = parsed;
      return parsed;
    } catch {
      return memorySession;
    }
  }
  return memorySession;
}

function writeSession(session: LocalSession): void {
  memorySession = session;
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors; the in-memory session still applies
    }
  }
}

function clearSessionStorage(): void {
  memorySession = null;
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

function notifyAuthChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
  }
}

/** Subscribe to sign-in / lock / unlock / sign-out changes. */
export function subscribeLocalAuthChange(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(AUTH_CHANGED_EVENT, onChange);
  return () => window.removeEventListener(AUTH_CHANGED_EVENT, onChange);
}

/** The clinician attached to the current session, or null when signed out. */
export function getSessionClinician(): SessionClinician | null {
  const session = readSession();
  if (!session) return null;
  return {
    userId: session.userId,
    nameAr: session.nameAr,
    nameEn: session.nameEn,
    role: session.role,
  };
}

/** True when a session exists and is not idle-locked. */
export function isAuthenticated(): boolean {
  const session = readSession();
  return Boolean(session && !session.locked);
}

/** True when a session exists but is idle-locked. */
export function isSessionLocked(): boolean {
  const session = readSession();
  return Boolean(session && session.locked);
}

/** Sign-in timestamp (ms since epoch), or null when signed out. */
export function getSessionStartedAt(): number | null {
  const session = readSession();
  return session ? session.signedInAt : null;
}

export function isValidPinFormat(pin: string): boolean {
  return /^[0-9]{4,8}$/.test(pin);
}

export function hasPin(userId: string): boolean {
  const user = getHospitalUsers().find(u => u.id === userId);
  return Boolean(user?.pinHash && user?.pinSalt);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(b => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function newSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

async function hashPin(pin: string, saltB64: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Secure PIN hashing is unavailable in this environment (WebCrypto PBKDF2 missing)'
    );
  }
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltB64) as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256
  );
  return bytesToBase64(new Uint8Array(bits));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Records a failed PIN attempt for `userId`. Returns the lock deadline
 * when the attempt trips the lockout, otherwise undefined.
 */
function recordFailedPinAttempt(
  user: { id: string; nameAr: string; nameEn: string; failedPinAttempts?: number },
  now: number
): number | undefined {
  const attempts = (user.failedPinAttempts ?? 0) + 1;
  if (attempts >= MAX_FAILED_PIN_ATTEMPTS) {
    const lockedUntil = now + PIN_LOCKOUT_MS;
    updateHospitalUser(user.id, {
      failedPinAttempts: attempts,
      pinLockedUntil: lockedUntil,
    });
    appendSystemAuditLog(
      `قفل حساب ${user.nameAr} لمدة 15 دقيقة بعد 5 محاولات PIN فاشلة`,
      `Locked the account of ${user.nameEn} for 15 minutes after 5 failed PIN attempts`,
      'AUTH',
      user.id
    );
    return lockedUntil;
  }
  updateHospitalUser(user.id, { failedPinAttempts: attempts });
  appendSystemAuditLog(
    `محاولة PIN خاطئة لحساب ${user.nameAr} (المحاولة ${attempts} من ${MAX_FAILED_PIN_ATTEMPTS})`,
    `Failed PIN attempt for ${user.nameEn} (attempt ${attempts} of ${MAX_FAILED_PIN_ATTEMPTS})`,
    'AUTH',
    user.id
  );
  return undefined;
}

function resetPinFailures(userId: string): void {
  updateHospitalUser(userId, { failedPinAttempts: 0, pinLockedUntil: undefined });
}

export async function signInWithPin(
  userId: string,
  pin: string
): Promise<SignInResult> {
  const user = getHospitalUsers().find(u => u.id === userId);
  // Do not reveal whether the user id exists: unknown user == wrong PIN.
  if (!user) return { ok: false, reason: 'wrong-pin' };
  if (!user.pinHash || !user.pinSalt) return { ok: false, reason: 'no-pin' };

  const now = Date.now();
  if (user.pinLockedUntil && user.pinLockedUntil > now) {
    return { ok: false, reason: 'locked', lockedUntil: user.pinLockedUntil };
  }

  const derived = await hashPin(pin, user.pinSalt);
  if (!timingSafeEqual(derived, user.pinHash)) {
    const lockedUntil = recordFailedPinAttempt(user, now);
    if (lockedUntil !== undefined) {
      return { ok: false, reason: 'locked', lockedUntil };
    }
    return { ok: false, reason: 'wrong-pin' };
  }

  resetPinFailures(user.id);
  const session: LocalSession = {
    userId: user.id,
    nameAr: user.nameAr,
    nameEn: user.nameEn,
    role: user.role,
    signedInAt: now,
    locked: false,
  };
  writeSession(session);
  appendSystemAuditLog(
    `تسجيل دخول: ${user.nameAr} (${user.role})`,
    `Signed in: ${user.nameEn} (${user.role})`,
    'AUTH'
  );
  // Restore this clinician's own unsynced archive (preserved at their last
  // sign-out) back into the sync queue, under the original author.
  try {
    syncQueue.restoreArchive(user.id);
  } catch {
    // A corrupt archive must not block sign-in; the queue stays as-is.
  }
  notifyAuthChanged();
  return { ok: true };
}

/**
 * First-time PIN creation for a user who has none yet. Throws when the PIN
 * format is invalid, the user is unknown, or a PIN already exists (use
 * `resetPinAsAdmin` for an already-authenticated admin reset instead).
 */
export async function createPin(userId: string, pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN must be 4–8 digits');
  }
  const user = getHospitalUsers().find(u => u.id === userId);
  if (!user) throw new Error('Unknown user');
  if (user.pinHash) {
    throw new Error('A PIN is already set for this user');
  }
  const salt = newSalt();
  const hash = await hashPin(pin, salt);
  updateHospitalUser(user.id, {
    pinHash: hash,
    pinSalt: salt,
    failedPinAttempts: 0,
    pinLockedUntil: undefined,
  });
  appendSystemAuditLog(
    `إنشاء رمز PIN لحساب ${user.nameAr}`,
    `Created a sign-in PIN for ${user.nameEn}`,
    'AUTH',
    user.id
  );
}

/**
 * Admin PIN reset for a locked-out (or otherwise stuck) user. Requires an
 * authenticated, unlocked `system_admin` session; throws otherwise. The
 * target user's failure counter and lock are cleared by the reset.
 */
export async function resetPinAsAdmin(
  targetUserId: string,
  newPin: string
): Promise<void> {
  const session = readSession();
  if (!session || session.locked) {
    throw new Error('PIN reset requires an authenticated admin session');
  }
  if (session.role !== 'system_admin') {
    throw new Error('Only a system administrator can reset a PIN');
  }
  if (!isValidPinFormat(newPin)) {
    throw new Error('PIN must be 4–8 digits');
  }
  const target = getHospitalUsers().find(u => u.id === targetUserId);
  if (!target) throw new Error('Unknown user');
  const salt = newSalt();
  const hash = await hashPin(newPin, salt);
  updateHospitalUser(target.id, {
    pinHash: hash,
    pinSalt: salt,
    failedPinAttempts: 0,
    pinLockedUntil: undefined,
  });
  appendSystemAuditLog(
    `إعادة تعيين رمز PIN لحساب ${target.nameAr} بواسطة مدير النظام`,
    `Reset the sign-in PIN for ${target.nameEn} (admin reset)`,
    'AUTH'
  );
}

/** Idle-lock the session. Preserves in-memory clinical state. */
export function lockSession(): void {
  const session = readSession();
  if (!session || session.locked) return;
  writeSession({ ...session, locked: true });
  appendSystemAuditLog(
    'قفل الجلسة مؤقتاً (قفل خمول) — البيانات السريرية محفوظة في الذاكرة',
    'Locked the session (idle lock) — in-memory clinical state preserved',
    'SESSION_LOCK'
  );
  notifyAuthChanged();
}

/**
 * Re-authenticate the locked session's clinician with their PIN.
 * Returns `{ ok: true }` when the session was not locked.
 */
export async function unlockSession(pin: string): Promise<UnlockResult> {
  const session = readSession();
  if (!session) return { ok: false, reason: 'wrong-pin' };
  if (!session.locked) return { ok: true };

  const user = getHospitalUsers().find(u => u.id === session.userId);
  if (!user?.pinHash || !user?.pinSalt) {
    return { ok: false, reason: 'wrong-pin' };
  }
  const now = Date.now();
  if (user.pinLockedUntil && user.pinLockedUntil > now) {
    return { ok: false, reason: 'locked', lockedUntil: user.pinLockedUntil };
  }
  const derived = await hashPin(pin, user.pinSalt);
  if (!timingSafeEqual(derived, user.pinHash)) {
    const lockedUntil = recordFailedPinAttempt(user, now);
    if (lockedUntil !== undefined) {
      return { ok: false, reason: 'locked', lockedUntil };
    }
    return { ok: false, reason: 'wrong-pin' };
  }

  resetPinFailures(user.id);
  writeSession({ ...session, locked: false });
  appendSystemAuditLog(
    'إلغاء قفل الجلسة بعد التحقق من PIN',
    'Unlocked the session after PIN verification',
    'SESSION_LOCK'
  );
  notifyAuthChanged();
  return { ok: true };
}

/**
 * Clear the local session (used by the Model A sign-out flow in
 * `authService.signOut`, which wipes local clinical data first).
 * When `skipAudit` is set the caller writes its own sign-out audit entry.
 */
export function signOutLocal(options?: { skipAudit?: boolean }): void {
  const session = readSession();
  if (session && !options?.skipAudit) {
    appendSystemAuditLog(
      `تسجيل خروج: ${session.nameAr}`,
      `Signed out: ${session.nameEn}`,
      'AUTH'
    );
  }
  clearSessionStorage();
  notifyAuthChanged();
}
