// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createPin,
  getSessionClinician,
  getSessionStartedAt,
  hasPin,
  isAuthenticated,
  isSessionLocked,
  lockSession,
  resetPinAsAdmin,
  signInWithPin,
  signOutLocal,
  unlockSession,
  PIN_LOCKOUT_MS,
} from './localAuth';
import {
  appendSystemAuditLog,
  getActiveHospitalUser,
  getHospitalUsers,
  getSystemAuditLogs,
  setActiveHospitalUser,
  updateHospitalUser,
} from './usersManager';

/** Clear every PIN credential + lock from the users directory between tests. */
function resetAllPinCredentials(): void {
  for (const user of getHospitalUsers()) {
    updateHospitalUser(user.id, {
      pinHash: undefined,
      pinSalt: undefined,
      failedPinAttempts: 0,
      pinLockedUntil: undefined,
    });
  }
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  signOutLocal();
  resetAllPinCredentials();
  vi.useRealTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const ADMIN_ID = 'user-admin-khaled-shormani';
const PHARM_ID = 'user-pharm-sarah';

describe('Local PIN auth (Phase 2, H1)', () => {
  it('creates a PIN and verifies it on sign-in, establishing a session', async () => {
    expect(hasPin(PHARM_ID)).toBe(false);

    await createPin(PHARM_ID, '123456');
    expect(hasPin(PHARM_ID)).toBe(true);

    const res = await signInWithPin(PHARM_ID, '123456');
    expect(res.ok).toBe(true);
    expect(isAuthenticated()).toBe(true);

    const clinician = getSessionClinician();
    expect(clinician?.userId).toBe(PHARM_ID);
    expect(clinician?.nameAr).toContain('سارة');
    expect(getSessionStartedAt()).toBeGreaterThan(0);

    // The active user now resolves from the session, not a silent default.
    expect(getActiveHospitalUser()?.id).toBe(PHARM_ID);
  });

  it('rejects a wrong PIN without creating a session', async () => {
    await createPin(PHARM_ID, '123456');

    const res = await signInWithPin(PHARM_ID, '000000');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('wrong-pin');
    expect(isAuthenticated()).toBe(false);
    expect(getSessionClinician()).toBeNull();
  });

  it('reports no-pin for a user who has not created one', async () => {
    const res = await signInWithPin(PHARM_ID, '123456');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('no-pin');
  });

  it('rejects invalid PINs at creation (non-digits, too short, too long)', async () => {
    await expect(createPin(PHARM_ID, '123')).rejects.toThrow(/4–8 digits/);
    await expect(createPin(PHARM_ID, '123456789')).rejects.toThrow(/4–8 digits/);
    await expect(createPin(PHARM_ID, '12ab')).rejects.toThrow(/4–8 digits/);
    expect(hasPin(PHARM_ID)).toBe(false);
  });

  it('refuses a second PIN creation for a user who already has one', async () => {
    await createPin(PHARM_ID, '123456');
    await expect(createPin(PHARM_ID, '654321')).rejects.toThrow(/already set/);
    // The original PIN still works.
    expect((await signInWithPin(PHARM_ID, '123456')).ok).toBe(true);
  });

  it('locks the account for 15 minutes after 5 failed attempts', async () => {
    vi.useFakeTimers();
    await createPin(PHARM_ID, '123456');

    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await signInWithPin(PHARM_ID, '000000');
      expect(res.ok).toBe(false);
      expect(res.reason).toBe('wrong-pin');
    }

    const fifth = await signInWithPin(PHARM_ID, '000000');
    expect(fifth.ok).toBe(false);
    expect(fifth.reason).toBe('locked');
    expect(fifth.lockedUntil).toBe(Date.now() + PIN_LOCKOUT_MS);

    // Locked user cannot sign in, even with the correct PIN.
    const whileLocked = await signInWithPin(PHARM_ID, '123456');
    expect(whileLocked.ok).toBe(false);
    expect(whileLocked.reason).toBe('locked');

    // 14 minutes later: still locked.
    await vi.advanceTimersByTimeAsync(14 * 60 * 1000);
    expect((await signInWithPin(PHARM_ID, '123456')).reason).toBe('locked');

    // After the full 15 minutes: the correct PIN works again.
    await vi.advanceTimersByTimeAsync(61 * 1000);
    const afterLock = await signInWithPin(PHARM_ID, '123456');
    expect(afterLock.ok).toBe(true);
    expect(isAuthenticated()).toBe(true);
  });

  it('clears the session on signOutLocal', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');
    expect(isAuthenticated()).toBe(true);

    signOutLocal();
    expect(isAuthenticated()).toBe(false);
    expect(getSessionClinician()).toBeNull();
    expect(getSessionStartedAt()).toBeNull();
  });

  it('returns null from getActiveHospitalUser with no session', () => {
    expect(getSessionClinician()).toBeNull();
    expect(getActiveHospitalUser()).toBeNull();
  });

  it('locks the session without signing out, and unlocks with the PIN', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');

    lockSession();
    expect(isAuthenticated()).toBe(false);
    expect(isSessionLocked()).toBe(true);
    // The locked session still knows who it belongs to (lock screen).
    expect(getSessionClinician()?.userId).toBe(PHARM_ID);
    // …and the active user still resolves while locked.
    expect(getActiveHospitalUser()?.id).toBe(PHARM_ID);

    const wrong = await unlockSession('000000');
    expect(wrong.ok).toBe(false);
    expect(wrong.reason).toBe('wrong-pin');
    expect(isSessionLocked()).toBe(true);

    const right = await unlockSession('123456');
    expect(right.ok).toBe(true);
    expect(isAuthenticated()).toBe(true);
    expect(isSessionLocked()).toBe(false);
  });

  it('lets an authenticated admin reset a locked-out user PIN; others cannot', async () => {
    await createPin(PHARM_ID, '123456');
    await createPin(ADMIN_ID, '999999');

    // No session at all → reset throws.
    await expect(resetPinAsAdmin(PHARM_ID, '111111')).rejects.toThrow(
      /authenticated admin session/
    );

    // A non-admin session → reset throws.
    await signInWithPin(PHARM_ID, '123456');
    await expect(resetPinAsAdmin(PHARM_ID, '111111')).rejects.toThrow(
      /Only a system administrator/
    );
    signOutLocal();

    // Lock the pharmacist out, then reset as admin.
    for (let i = 0; i < 5; i++) {
      await signInWithPin(PHARM_ID, '000000');
    }
    expect((await signInWithPin(PHARM_ID, '123456')).reason).toBe('locked');

    await signInWithPin(ADMIN_ID, '999999');
    await resetPinAsAdmin(PHARM_ID, '111111');
    signOutLocal();

    const res = await signInWithPin(PHARM_ID, '111111');
    expect(res.ok).toBe(true);
  });

  it('setActiveHospitalUser refuses without a session and refuses identity switches', async () => {
    await createPin(PHARM_ID, '123456');

    expect(setActiveHospitalUser(PHARM_ID)).toBe(false);

    await signInWithPin(PHARM_ID, '123456');
    // Same user: allowed.
    expect(setActiveHospitalUser(PHARM_ID)).toBe(true);
    // Different user (privilege escalation by one click): refused.
    expect(setActiveHospitalUser(ADMIN_ID)).toBe(false);
    expect(getActiveHospitalUser()?.id).toBe(PHARM_ID);
  });

  it('keeps the audit log append-only: 90+ entries are all retained', () => {
    const before = getSystemAuditLogs().length;
    for (let i = 0; i < 95; i++) {
      appendSystemAuditLog(`إجراء اختبار ${i}`, `Test action ${i}`, 'AUTH');
    }
    const logs = getSystemAuditLogs();
    expect(logs.length).toBe(before + 95);
    expect(logs.some(e => e.actionEn === 'Test action 0')).toBe(true);
    expect(logs.some(e => e.actionEn === 'Test action 94')).toBe(true);
  });
});
