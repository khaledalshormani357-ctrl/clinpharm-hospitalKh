// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ACTIVATION_CODE_STORAGE_KEY,
  createPin,
  getSessionClinician,
  getSessionStartedAt,
  hasPin,
  isAuthenticated,
  isBootstrapPinCreationAllowed,
  isSessionLocked,
  lockSession,
  mintActivationCode,
  resetPinAsAdmin,
  signInWithPin,
  signOutLocal,
  unlockSession,
  PIN_LOCKOUT_MS,
} from './localAuth';
import {
  appendSystemAuditLog,
  deleteHospitalUser,
  getActiveHospitalUser,
  getHospitalUsers,
  getSystemAuditLogs,
  saveHospitalUsers,
  setActiveHospitalUser,
  updateHospitalUser,
} from './usersManager';

/** Session JSON key (slim session: { userId, signedInAt, sessionId }). */
const SESSION_KEY = 'clinpharm_local_session_v1';

/** Clear every PIN credential + lock from the users directory between tests. */
function resetAllPinCredentials(): void {
  for (const user of getHospitalUsers()) {
    updateHospitalUser(user.id, {
      pinHash: undefined,
      pinSalt: undefined,
      failedPinAttempts: 0,
      pinLockedUntil: undefined,
      sessionLocked: undefined,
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
const AHMED_ID = 'user-pharm-ahmed';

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
    // Bootstrap: the admin claims the first PIN; the pharmacist PIN is
    // then created from the authenticated admin session (review item 1).
    await createPin(ADMIN_ID, '999999');
    await signInWithPin(ADMIN_ID, '999999');
    await createPin(PHARM_ID, '123456');
    signOutLocal();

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

  it('blocks PIN takeover: once any PIN exists, unauthenticated createPin throws', async () => {
    await createPin(ADMIN_ID, '999999');

    // No session — a device holder must not claim another account,
    // including the system-admin account, by setting its first PIN.
    await expect(createPin(PHARM_ID, '123456')).rejects.toThrow(
      /requires an authenticated admin session or a valid activation code/
    );
    expect(hasPin(PHARM_ID)).toBe(false);
    await expect(createPin(ADMIN_ID, '111111')).rejects.toThrow(/already set/);
  });

  it('bootstrap PIN creation is allowed only while no user has a PIN', async () => {
    expect(isBootstrapPinCreationAllowed()).toBe(true);
    await createPin(PHARM_ID, '123456');
    expect(isBootstrapPinCreationAllowed()).toBe(false);
  });

  it('lets an authenticated admin create a PIN for another user; a non-admin cannot', async () => {
    await createPin(ADMIN_ID, '999999');
    await signInWithPin(ADMIN_ID, '999999');
    await createPin(PHARM_ID, '123456');
    signOutLocal();

    expect((await signInWithPin(PHARM_ID, '123456')).ok).toBe(true);

    // A non-admin session cannot create PINs for other users.
    await expect(createPin(AHMED_ID, '222222')).rejects.toThrow(
      /requires an authenticated admin session or a valid activation code/
    );
    expect(hasPin(AHMED_ID)).toBe(false);
  });

  it('activation code: admin mints a code, the user creates a PIN, and the code is single-use', async () => {
    await createPin(ADMIN_ID, '999999');
    await signInWithPin(ADMIN_ID, '999999');
    const code = await mintActivationCode(PHARM_ID);
    expect(code).toMatch(/^[0-9]{8}$/);
    signOutLocal();

    await createPin(PHARM_ID, '123456', { activationCode: code });
    expect((await signInWithPin(PHARM_ID, '123456')).ok).toBe(true);
    signOutLocal();

    // The same code cannot be used a second time (for another user).
    await expect(
      createPin(AHMED_ID, '222222', { activationCode: code })
    ).rejects.toThrow(/Invalid activation code/);
    expect(hasPin(AHMED_ID)).toBe(false);
  });

  it('activation code: an expired code is rejected', async () => {
    await createPin(ADMIN_ID, '999999');
    await signInWithPin(ADMIN_ID, '999999');
    const code = await mintActivationCode(PHARM_ID);
    signOutLocal();

    // Age the stored record past its 10-minute expiry.
    const raw = localStorage.getItem(ACTIVATION_CODE_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const records = JSON.parse(raw as string) as Array<Record<string, unknown>>;
    expect(records.length).toBe(1);
    records[0].expiresAt = Date.now() - 1000;
    localStorage.setItem(ACTIVATION_CODE_STORAGE_KEY, JSON.stringify(records));

    await expect(
      createPin(PHARM_ID, '123456', { activationCode: code })
    ).rejects.toThrow(/expired/);
    expect(hasPin(PHARM_ID)).toBe(false);
  });

  it('activation code: a wrong code is rejected and the real code still works', async () => {
    await createPin(ADMIN_ID, '999999');
    await signInWithPin(ADMIN_ID, '999999');
    const code = await mintActivationCode(PHARM_ID);
    signOutLocal();

    const wrong = code === '00000000' ? '11111111' : '00000000';
    await expect(
      createPin(PHARM_ID, '123456', { activationCode: wrong })
    ).rejects.toThrow(/Invalid activation code/);
    expect(hasPin(PHARM_ID)).toBe(false);

    // The failed attempt did not burn the real code.
    await createPin(PHARM_ID, '123456', { activationCode: code });
    expect(hasPin(PHARM_ID)).toBe(true);
  });

  it('activation code: minting requires an authenticated admin session', async () => {
    await expect(mintActivationCode(PHARM_ID)).rejects.toThrow(
      /authenticated admin session/
    );

    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');
    await expect(mintActivationCode(AHMED_ID)).rejects.toThrow(
      /authenticated admin session/
    );
  });

  it('tampered sessionStorage role grants no admin rights', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');

    // Attacker rewrites sessionStorage, claiming to be the system admin.
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        userId: PHARM_ID,
        signedInAt: Date.now(),
        sessionId: 'tampered-session',
        role: 'system_admin',
        nameAr: 'د. خالد الشرماني',
        nameEn: 'Dr. Khaled Al-Shormani',
        locked: false,
      })
    );

    const clinician = getSessionClinician();
    expect(clinician?.role).toBe('clinical_pharmacist');
    expect(clinician?.nameAr).toContain('سارة');
    await expect(resetPinAsAdmin(PHARM_ID, '111111')).rejects.toThrow(
      /Only a system administrator/
    );
  });

  it('tampered sessionStorage cannot clear an idle lock', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');

    lockSession();
    expect(isSessionLocked()).toBe(true);

    // Attacker rewrites sessionStorage with a fresh-looking, unlocked session.
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        userId: PHARM_ID,
        signedInAt: Date.now(),
        sessionId: 'fresh-looking-session',
      })
    );

    expect(isSessionLocked()).toBe(true);
    expect(isAuthenticated()).toBe(false);

    const unlocked = await unlockSession('123456');
    expect(unlocked.ok).toBe(true);
    expect(isSessionLocked()).toBe(false);
    expect(isAuthenticated()).toBe(true);
  });

  it('deleting the session user invalidates the session', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');
    expect(isAuthenticated()).toBe(true);

    const user = getHospitalUsers().find(u => u.id === PHARM_ID);
    expect(user).toBeDefined();
    try {
      deleteHospitalUser(PHARM_ID);
      expect(getSessionClinician()).toBeNull();
      expect(isAuthenticated()).toBe(false);
      expect(getActiveHospitalUser()).toBeNull();
    } finally {
      // Restore the seeded user for the remaining tests in this file.
      if (user) saveHospitalUsers([...getHospitalUsers(), user]);
    }
  });

  it('corrupt session JSON signs out and clears storage', async () => {
    await createPin(PHARM_ID, '123456');
    await signInWithPin(PHARM_ID, '123456');
    expect(isAuthenticated()).toBe(true);

    sessionStorage.setItem(SESSION_KEY, 'not-json{{{');
    expect(getSessionClinician()).toBeNull();
    expect(isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    expect(getSessionStartedAt()).toBeNull();
  });

  it('10 concurrent wrong PINs lock the account with exactly 5 failures', async () => {
    await createPin(PHARM_ID, '123456');

    const results = await Promise.all(
      Array.from({ length: 10 }, () => signInWithPin(PHARM_ID, '000000'))
    );
    expect(results.every(r => r.ok === false)).toBe(true);
    // Attempts 1–4: wrong-pin; 5th trips the lock; 6–10 see the lock.
    expect(results.filter(r => r.reason === 'locked').length).toBe(6);
    expect(
      getHospitalUsers().find(u => u.id === PHARM_ID)?.failedPinAttempts
    ).toBe(5);
    expect((await signInWithPin(PHARM_ID, '123456')).reason).toBe('locked');
  });

  it('sequential wrong PINs lock at exactly 5 failures', async () => {
    await createPin(PHARM_ID, '123456');
    for (let i = 0; i < 5; i++) {
      await signInWithPin(PHARM_ID, '000000');
    }
    expect(
      getHospitalUsers().find(u => u.id === PHARM_ID)?.failedPinAttempts
    ).toBe(5);
    expect((await signInWithPin(PHARM_ID, '123456')).reason).toBe('locked');
  });

  it('correct PIN after failures resets the counter to 0', async () => {
    await createPin(PHARM_ID, '123456');

    for (let i = 0; i < 3; i++) {
      expect((await signInWithPin(PHARM_ID, '000000')).reason).toBe(
        'wrong-pin'
      );
    }
    expect(
      getHospitalUsers().find(u => u.id === PHARM_ID)?.failedPinAttempts
    ).toBe(3);

    expect((await signInWithPin(PHARM_ID, '123456')).ok).toBe(true);
    expect(
      getHospitalUsers().find(u => u.id === PHARM_ID)?.failedPinAttempts
    ).toBe(0);
  });
});
