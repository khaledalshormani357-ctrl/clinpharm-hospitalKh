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
 * PIN creation is AUTHORIZED, not open (review item 1): an unauthenticated
 * device holder must not be able to claim an account — including the
 * system-admin account — by setting its first PIN. A PIN may be created
 * only (a) while NO user in the directory has any PIN yet (first-run
 * bootstrap), (b) from an authenticated, unlocked `system_admin` session,
 * or (c) with a single-use, 10-minute activation code minted by an admin.
 * The admin role for (b)/(c) is always read from the users directory,
 * never from session JSON.
 *
 * SLIM SESSION (review item 2): sessionStorage holds ONLY
 * `{ userId, signedInAt, sessionId }`. Role, display names and the
 * idle-lock flag are NEVER stored there — they are re-derived from the
 * users directory on every read, so editing sessionStorage in devtools
 * cannot grant a role or clear a lock. The idle-lock flag lives on the
 * user record (`HospitalUser.sessionLocked`). `readSession()` validates
 * the stored shape strictly and requires the user to still exist in the
 * directory; on ANY parse/shape/user failure it clears sessionStorage
 * AND the in-memory session and returns null — a corrupt or tampered
 * session never resurrects a stale one.
 *
 * HONEST RESIDUAL: the users directory itself is plaintext localStorage,
 * so a local attacker who edits the directory directly can still change
 * a role or clear `sessionLocked` on the record. This module stops
 * session-tampering and unauthenticated PIN claiming; it does NOT stop a
 * local attacker with write access to stored data. The real fix is
 * server-side verification (owner decision D3).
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
import type { HospitalUser } from './usersManager';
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
/** Activation codes are 8 numeric digits. */
export const ACTIVATION_CODE_LENGTH = 8;
/** Activation codes expire 10 minutes after minting. */
export const ACTIVATION_CODE_TTL_MS = 10 * 60 * 1000;
/**
 * localStorage key for activation-code records. Only SHA-256 hashes are
 * stored — the code itself is returned to the minter once and never
 * persisted. Exported for tests (expiry manipulation).
 */
export const ACTIVATION_CODE_STORAGE_KEY = 'clinpharm_activation_codes_v1';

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

/**
 * Slim session — see the module header. Only the owner's user id, the
 * sign-in timestamp and a random session id. Everything else (role,
 * names, lock state) is re-derived from the users directory on read.
 */
interface LocalSession {
  userId: string;
  signedInAt: number;
  sessionId: string;
}

/** In-memory fallback when `sessionStorage` is unavailable (Node/tests). */
let memorySession: LocalSession | null = null;

function readSession(): LocalSession | null {
  if (typeof sessionStorage !== 'undefined') {
    let raw: string | null;
    try {
      raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      // Storage unreadable; fall back to the in-memory session.
      return memorySession;
    }
    if (!raw) {
      memorySession = null;
      return null;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Corrupt JSON must never resurrect a stale session.
      clearSessionStorage();
      return null;
    }
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof (parsed as LocalSession).userId !== 'string' ||
      typeof (parsed as LocalSession).signedInAt !== 'number' ||
      typeof (parsed as LocalSession).sessionId !== 'string'
    ) {
      // Wrong shape (or a hand-crafted object missing required fields):
      // untrusted, discard it entirely.
      clearSessionStorage();
      return null;
    }
    const session = parsed as LocalSession;
    // The session is only valid while its user still exists in the
    // directory — a deleted user invalidates the session immediately.
    if (!getHospitalUsers().some(u => u.id === session.userId)) {
      clearSessionStorage();
      return null;
    }
    memorySession = session;
    return session;
  }
  // No sessionStorage (Node/tests): in-memory session only, still
  // validated against the directory.
  const session = memorySession;
  if (session && !getHospitalUsers().some(u => u.id === session.userId)) {
    memorySession = null;
    return null;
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

/**
 * The session, resolved against the users directory. Null when signed out
 * or when the session's user no longer exists (readSession already
 * cleared the session in that case; the lookup here is belt-and-braces).
 */
function getSessionUser(): { session: LocalSession; user: HospitalUser } | null {
  const session = readSession();
  if (!session) return null;
  const user = getHospitalUsers().find(u => u.id === session.userId);
  if (!user) return null;
  return { session, user };
}

/**
 * The clinician attached to the current session, or null when signed out.
 * Name and role are re-derived from the users directory on every call —
 * session JSON never carries them, so tampering with it cannot change
 * who the session claims to be.
 */
export function getSessionClinician(): SessionClinician | null {
  const resolved = getSessionUser();
  if (!resolved) return null;
  const { user } = resolved;
  return {
    userId: user.id,
    nameAr: user.nameAr,
    nameEn: user.nameEn,
    role: user.role,
  };
}

/** True when a session exists and is not idle-locked. */
export function isAuthenticated(): boolean {
  const resolved = getSessionUser();
  if (!resolved) return false;
  return !resolved.user.sessionLocked;
}

/** True when a session exists but is idle-locked (flag on the user record). */
export function isSessionLocked(): boolean {
  const resolved = getSessionUser();
  if (!resolved) return false;
  return Boolean(resolved.user.sessionLocked);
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

async function sha256Base64(input: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Secure hashing is unavailable in this environment (WebCrypto SHA-256 missing)'
    );
  }
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input)
  );
  return bytesToBase64(new Uint8Array(digest));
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
 * Per-user serialization (review item 3): concurrent PIN attempts for the
 * same user are chained so they cannot race on the failure counter while
 * one of them is still hashing. Different users proceed independently.
 * The stored chain never rejects, so a failed attempt cannot break later
 * ones.
 */
const userLocks = new Map<string, Promise<void>>();

function withUserLock<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const previous = userLocks.get(userId) ?? Promise.resolve();
  const run = previous.then(fn);
  userLocks.set(
    userId,
    run.then(
      () => undefined,
      () => undefined
    )
  );
  return run;
}

/**
 * Records a failed PIN attempt for `userId`. Re-reads the user record
 * fresh from the directory (never trusts a pre-hash snapshot), so
 * parallel attempts cannot all increment from the same stale counter.
 * Returns the lock deadline when the attempt trips the lockout,
 * otherwise undefined.
 */
function recordFailedPinAttempt(
  userId: string,
  now: number
): number | undefined {
  const user = getHospitalUsers().find(u => u.id === userId);
  if (!user) return undefined;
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
  updateHospitalUser(userId, {
    failedPinAttempts: 0,
    pinLockedUntil: undefined,
    sessionLocked: undefined,
  });
}

export async function signInWithPin(
  userId: string,
  pin: string
): Promise<SignInResult> {
  return withUserLock(userId, async () => {
    const user = getHospitalUsers().find(u => u.id === userId);
    // Do not reveal whether the user id exists: unknown user == wrong PIN.
    if (!user) return { ok: false, reason: 'wrong-pin' };
    if (!user.pinHash || !user.pinSalt) return { ok: false, reason: 'no-pin' };

    const now = Date.now();
    if (user.pinLockedUntil && user.pinLockedUntil > now) {
      return { ok: false, reason: 'locked', lockedUntil: user.pinLockedUntil };
    }

    const derived = await hashPin(pin, user.pinSalt);
    // Fresh re-read AFTER the await: the counter/lock may have changed
    // while this attempt was hashing. The fresh record decides the lock
    // check, the hash comparison and the failure recording.
    const fresh = getHospitalUsers().find(u => u.id === userId);
    if (!fresh?.pinHash || !fresh?.pinSalt) {
      return { ok: false, reason: 'wrong-pin' };
    }
    if (fresh.pinLockedUntil && fresh.pinLockedUntil > Date.now()) {
      return { ok: false, reason: 'locked', lockedUntil: fresh.pinLockedUntil };
    }
    if (!timingSafeEqual(derived, fresh.pinHash)) {
      const lockedUntil = recordFailedPinAttempt(fresh.id, Date.now());
      if (lockedUntil !== undefined) {
        return { ok: false, reason: 'locked', lockedUntil };
      }
      return { ok: false, reason: 'wrong-pin' };
    }

    resetPinFailures(fresh.id);
    const session: LocalSession = {
      userId: fresh.id,
      signedInAt: Date.now(),
      sessionId: newSalt(),
    };
    writeSession(session);
    appendSystemAuditLog(
      `تسجيل دخول: ${fresh.nameAr} (${fresh.role})`,
      `Signed in: ${fresh.nameEn} (${fresh.role})`,
      'AUTH'
    );
    // Restore this clinician's own unsynced archive (preserved at their last
    // sign-out) back into the sync queue, under the original author.
    try {
      syncQueue.restoreArchive(fresh.id);
    } catch {
      // A corrupt archive must not block sign-in; the queue stays as-is.
    }
    notifyAuthChanged();
    return { ok: true };
  });
}

/**
 * True only while NO user in the directory has any PIN set. This is the
 * first-run bootstrap condition: the very first PIN may be created
 * without a session, so the device can be provisioned at all.
 */
export function isBootstrapPinCreationAllowed(): boolean {
  return !getHospitalUsers().some(u => Boolean(u.pinHash));
}

/**
 * The caller of a privileged operation, resolved from the users
 * directory — never from session JSON. Null unless there is a session
 * for a `system_admin` whose session is not idle-locked.
 */
function getAuthenticatedAdminUser(): HospitalUser | null {
  const resolved = getSessionUser();
  if (!resolved) return null;
  const { user } = resolved;
  if (user.role !== 'system_admin' || user.sessionLocked) return null;
  return user;
}

interface ActivationCodeRecord {
  id: string;
  userId: string;
  /** SHA-256 hash of the code — the code itself is never stored. */
  codeHash: string;
  expiresAt: number;
  createdByUserId: string;
  createdAt: number;
}

/** In-memory fallback when localStorage is unavailable (Node/tests). */
let memoryActivationCodes: ActivationCodeRecord[] = [];

function readActivationCodes(): ActivationCodeRecord[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return memoryActivationCodes;
  }
  try {
    const raw = localStorage.getItem(ACTIVATION_CODE_STORAGE_KEY);
    if (!raw) {
      // No stored codes: the store is empty (also clears any stale
      // in-memory copy left after an external localStorage.clear()).
      memoryActivationCodes = [];
      return memoryActivationCodes;
    }
    const parsed = JSON.parse(raw) as ActivationCodeRecord[];
    if (!Array.isArray(parsed)) return memoryActivationCodes;
    memoryActivationCodes = parsed;
    return parsed;
  } catch {
    return memoryActivationCodes;
  }
}

function writeActivationCodes(codes: ActivationCodeRecord[]): void {
  memoryActivationCodes = codes;
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(ACTIVATION_CODE_STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // ignore storage errors
  }
}

function newActivationCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const value =
    ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  return String(value % 10 ** ACTIVATION_CODE_LENGTH).padStart(
    ACTIVATION_CODE_LENGTH,
    '0'
  );
}

/**
 * Mint a single-use activation code for `targetUserId`. Admin-only: the
 * caller must hold an authenticated, unlocked `system_admin` session
 * (role read from the users directory). Returns the 8-digit code ONCE —
 * only its SHA-256 hash is stored, so it cannot be recovered afterwards.
 * The code expires after `ACTIVATION_CODE_TTL_MS` and is deleted on first
 * successful use.
 */
export async function mintActivationCode(
  targetUserId: string
): Promise<string> {
  const admin = getAuthenticatedAdminUser();
  if (!admin) {
    throw new Error(
      'Minting an activation code requires an authenticated admin session'
    );
  }
  const target = getHospitalUsers().find(u => u.id === targetUserId);
  if (!target) throw new Error('Unknown user');
  const code = newActivationCode();
  const record: ActivationCodeRecord = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId: target.id,
    codeHash: await sha256Base64(code),
    expiresAt: Date.now() + ACTIVATION_CODE_TTL_MS,
    createdByUserId: admin.id,
    createdAt: Date.now(),
  };
  writeActivationCodes([...readActivationCodes(), record]);
  appendSystemAuditLog(
    `إصدار رمز تفعيل لحساب ${target.nameAr} (صالح 10 دقائق، استخدام واحد)`,
    `Minted a single-use activation code for ${target.nameEn} (valid 10 minutes)`,
    'AUTH',
    target.id
  );
  return code;
}

/**
 * Validate and consume an activation code for `userId`. Single-use: the
 * record is deleted on success (and on expiry). Throws on an unknown,
 * wrong or expired code; every attempt is audited.
 */
async function consumeActivationCode(
  userId: string,
  code: string
): Promise<void> {
  const codes = readActivationCodes();
  const codeHash = await sha256Base64(code);
  const index = codes.findIndex(
    c => c.userId === userId && timingSafeEqual(c.codeHash, codeHash)
  );
  const target = getHospitalUsers().find(u => u.id === userId);
  const targetNameAr = target?.nameAr ?? userId;
  const targetNameEn = target?.nameEn ?? userId;
  if (index === -1) {
    appendSystemAuditLog(
      `محاولة استخدام رمز تفعيل غير صالح لحساب ${targetNameAr}`,
      `Failed activation code attempt for ${targetNameEn}`,
      'AUTH',
      userId
    );
    throw new Error('Invalid activation code');
  }
  const record = codes[index];
  if (record.expiresAt <= Date.now()) {
    writeActivationCodes(codes.filter((_, i) => i !== index));
    appendSystemAuditLog(
      `محاولة استخدام رمز تفعيل منتهي الصلاحية لحساب ${targetNameAr}`,
      `Expired activation code presented for ${targetNameEn}`,
      'AUTH',
      userId
    );
    throw new Error('Activation code has expired');
  }
  writeActivationCodes(codes.filter((_, i) => i !== index));
  appendSystemAuditLog(
    `تم استخدام رمز التفعيل لحساب ${targetNameAr} (استخدام واحد)`,
    `Activation code consumed for ${targetNameEn} (single use)`,
    'AUTH',
    userId
  );
}

/**
 * First-time PIN creation for a user who has none yet. Throws when the PIN
 * format is invalid, the user is unknown, or a PIN already exists (use
 * `resetPinAsAdmin` for an already-authenticated admin reset instead).
 *
 * Authorization (review item 1), checked in order: (a) the target must
 * not already have a PIN; (b) unauthenticated creation is allowed ONLY
 * while no user in the directory has any PIN (first-run bootstrap);
 * (c) an authenticated, unlocked admin session may create a PIN for any
 * user; (d) a valid single-use activation code for that user (see
 * `mintActivationCode`) may be consumed instead; (e) anything else
 * throws. The admin role is read from the users directory, never from
 * session JSON.
 */
export async function createPin(
  userId: string,
  pin: string,
  opts?: { activationCode?: string }
): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN must be 4–8 digits');
  }
  const user = getHospitalUsers().find(u => u.id === userId);
  if (!user) throw new Error('Unknown user');
  if (user.pinHash) {
    throw new Error('A PIN is already set for this user');
  }
  const admin = getAuthenticatedAdminUser();
  if (!admin && !isBootstrapPinCreationAllowed()) {
    if (opts?.activationCode) {
      await consumeActivationCode(userId, opts.activationCode);
    } else {
      throw new Error(
        'PIN creation requires an authenticated admin session or a valid activation code'
      );
    }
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
 * admin role is read from the users directory, never from session JSON.
 * The target user's failure counter and lock are cleared by the reset.
 */
export async function resetPinAsAdmin(
  targetUserId: string,
  newPin: string
): Promise<void> {
  const session = readSession();
  if (!session) {
    throw new Error('PIN reset requires an authenticated admin session');
  }
  const caller = getHospitalUsers().find(u => u.id === session.userId);
  if (!caller || caller.sessionLocked) {
    throw new Error('PIN reset requires an authenticated admin session');
  }
  if (caller.role !== 'system_admin') {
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

/**
 * Idle-lock the session. Preserves in-memory clinical state. The lock
 * lives on the user record (`sessionLocked`), NOT in session JSON, so
 * rewriting sessionStorage cannot clear it.
 */
export function lockSession(): void {
  const resolved = getSessionUser();
  if (!resolved) return;
  const { user } = resolved;
  if (user.sessionLocked) return;
  updateHospitalUser(user.id, { sessionLocked: true });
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
  return withUserLock(session.userId, async () => {
    // Re-read inside the lock: the session may have ended while queued.
    const current = readSession();
    if (!current || current.userId !== session.userId) {
      return { ok: false, reason: 'wrong-pin' };
    }
    const user = getHospitalUsers().find(u => u.id === current.userId);
    if (!user) return { ok: false, reason: 'wrong-pin' };
    if (!user.sessionLocked) return { ok: true };
    if (!user.pinHash || !user.pinSalt) {
      return { ok: false, reason: 'wrong-pin' };
    }
    const now = Date.now();
    if (user.pinLockedUntil && user.pinLockedUntil > now) {
      return { ok: false, reason: 'locked', lockedUntil: user.pinLockedUntil };
    }
    const derived = await hashPin(pin, user.pinSalt);
    // Fresh re-read AFTER the await (review item 3).
    const fresh = getHospitalUsers().find(u => u.id === current.userId);
    if (!fresh?.pinHash || !fresh?.pinSalt) {
      return { ok: false, reason: 'wrong-pin' };
    }
    if (fresh.pinLockedUntil && fresh.pinLockedUntil > Date.now()) {
      return { ok: false, reason: 'locked', lockedUntil: fresh.pinLockedUntil };
    }
    if (!timingSafeEqual(derived, fresh.pinHash)) {
      const lockedUntil = recordFailedPinAttempt(fresh.id, Date.now());
      if (lockedUntil !== undefined) {
        return { ok: false, reason: 'locked', lockedUntil };
      }
      return { ok: false, reason: 'wrong-pin' };
    }

    resetPinFailures(fresh.id);
    appendSystemAuditLog(
      'إلغاء قفل الجلسة بعد التحقق من PIN',
      'Unlocked the session after PIN verification',
      'SESSION_LOCK'
    );
    notifyAuthChanged();
    return { ok: true };
  });
}

/**
 * Clear the local session (used by the Model A sign-out flow in
 * `authService.signOut`, which wipes local clinical data first).
 * When `skipAudit` is set the caller writes its own sign-out audit entry.
 * The display name is looked up from the users directory — session JSON
 * no longer carries names.
 */
export function signOutLocal(options?: { skipAudit?: boolean }): void {
  const session = readSession();
  if (session && !options?.skipAudit) {
    const user = getHospitalUsers().find(u => u.id === session.userId);
    appendSystemAuditLog(
      `تسجيل خروج: ${user?.nameAr ?? session.userId}`,
      `Signed out: ${user?.nameEn ?? session.userId}`,
      'AUTH'
    );
  }
  clearSessionStorage();
  notifyAuthChanged();
}
