import { useEffect, useState } from 'react';
import {
  getHospitalUsers,
  subscribeHospitalUsers,
  type HospitalUser,
} from '../lib/usersManager';
import {
  ACTIVATION_CODE_LENGTH,
  createPin,
  getSessionClinician,
  hasPin,
  isAuthenticated,
  isBootstrapPinCreationAllowed,
  isValidPinFormat,
  signInWithPin,
  unlockSession,
  MAX_FAILED_PIN_ATTEMPTS,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  type SessionClinician,
} from '../lib/localAuth';

export interface LocalSignInProps {
  /** 'signin' = full sign-in screen; 'locked' = compact idle-lock screen. */
  mode: 'signin' | 'locked';
  /** The clinician whose session is locked (locked mode only). */
  lockedUser?: SessionClinician | null;
  /** Called after a successful sign-in / unlock so the app can re-render. */
  onAuthenticated: () => void;
  /** Locked mode only: fully sign out first, then show the sign-in screen. */
  onSwitchUser: () => void;
}

function formatRemainingLock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}` : `${seconds} ث`;
}

export function LocalSignIn({
  mode,
  lockedUser,
  onAuthenticated,
  onSwitchUser,
}: LocalSignInProps) {
  const [users, setUsers] = useState<HospitalUser[]>(() => getHospitalUsers());
  const [selectedUserId, setSelectedUserId] = useState<string>(
    () => getHospitalUsers()[0]?.id ?? ''
  );
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [activationCode, setActivationCode] = useState('');
  const [isCreatingPin, setIsCreatingPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => subscribeHospitalUsers(() => setUsers(getHospitalUsers())), []);

  // Tick once a second while a lock countdown is shown.
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  const selectedUser =
    mode === 'locked'
      ? users.find(u => u.id === lockedUser?.userId) ?? null
      : users.find(u => u.id === selectedUserId) ?? users[0] ?? null;

  const needsPinCreation =
    mode === 'signin' && selectedUser !== null && !hasPin(selectedUser.id);

  // Review items 1–3 (PIN takeover): a first PIN may be created only (a) on
  // a fresh device where NO user has a PIN yet (bootstrap), (b) by an
  // authenticated admin, or (c) with a single-use admin-minted activation
  // code. There is no admin session while this screen is shown (App renders
  // LocalSignIn only with no session), so in practice the paths here are
  // bootstrap (no code) or activation code (code required). The admin-session
  // check is kept defensively in case this screen is ever rendered with a
  // session present.
  const sessionClinician =
    mode === 'signin' ? getSessionClinician() : null;
  const isAdminSession =
    isAuthenticated() && sessionClinician?.role === 'system_admin';
  const needsActivationCode =
    (needsPinCreation || isCreatingPin) &&
    !isBootstrapPinCreationAllowed() &&
    !isAdminSession;

  // Reset the form only when the selected user changes. A lock applied to
  // the SAME user (5th failed attempt) is surfaced by the submit handler
  // itself, so it must not be cleared by this effect.
  const selectedUserKey = selectedUser?.id ?? '';
  useEffect(() => {
    const until = selectedUser?.pinLockedUntil ?? null;
    setLockedUntil(until && until > Date.now() ? until : null);
    setError(null);
    setPin('');
    setConfirmPin('');
    setActivationCode('');
    setIsCreatingPin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserKey]);

  const lockedRemainingMs =
    lockedUntil !== null ? Math.max(0, lockedUntil - now) : 0;

  async function handleSubmit() {
    if (!selectedUser || busy) return;
    if (lockedUntil !== null && lockedUntil > Date.now()) return;
    setError(null);

    if (mode === 'locked') {
      if (!isValidPinFormat(pin)) {
        setError(`رمز PIN غير صالح — أدخل ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} أرقام.`);
        return;
      }
      setBusy(true);
      try {
        const res = await unlockSession(pin);
        if (res.ok) {
          onAuthenticated();
          return;
        }
        if (res.reason === 'locked' && res.lockedUntil) {
          setLockedUntil(res.lockedUntil);
          setError('الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة.');
        } else {
          setError('رمز PIN غير صحيح — حاول مرة أخرى.');
        }
      } finally {
        setBusy(false);
        setPin('');
      }
      return;
    }

    // Sign-in mode: create-PIN flow for users who have none yet.
    if (needsPinCreation || isCreatingPin) {
      // A code is required unless this is a fresh-device bootstrap (or an
      // authenticated admin is creating the PIN). Never submit a PIN
      // creation without the code when one is required.
      if (needsActivationCode) {
        if (!activationCode) {
          setError(
            'رمز التفعيل مطلوب — اطلب رمز تفعيل لمرة واحدة من مدير النظام لإنشاء رمز PIN لهذا الحساب.'
          );
          return;
        }
        if (activationCode.length !== ACTIVATION_CODE_LENGTH) {
          setError(
            `رمز التفعيل غير صحيح — يجب أن يكون ${ACTIVATION_CODE_LENGTH} أرقام.`
          );
          return;
        }
      }
      if (!isValidPinFormat(pin)) {
        setError(`رمز PIN يجب أن يكون ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} أرقام.`);
        return;
      }
      if (pin !== confirmPin) {
        setError('تأكيد رمز PIN غير مطابق — أعد إدخاله.');
        return;
      }
      setBusy(true);
      try {
        await createPin(
          selectedUser.id,
          pin,
          needsActivationCode ? { activationCode } : undefined
        );
        const res = await signInWithPin(selectedUser.id, pin);
        if (res.ok) {
          onAuthenticated();
          return;
        }
        setError('تم إنشاء رمز PIN لكن تسجيل الدخول فشل — حاول مرة أخرى.');
      } catch (err) {
        if (
          needsActivationCode &&
          err instanceof Error &&
          /تفعيل|activation|code/i.test(err.message)
        ) {
          setError(
            'رمز التفعيل غير صحيح أو منتهي — اطلب رمزاً جديداً من مدير النظام.'
          );
        } else {
          setError(err instanceof Error ? err.message : 'تعذّر إنشاء رمز PIN.');
        }
      } finally {
        setBusy(false);
        setPin('');
        setConfirmPin('');
        setActivationCode('');
      }
      return;
    }

    if (!isValidPinFormat(pin)) {
      setError(`رمز PIN غير صالح — أدخل ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} أرقام.`);
      return;
    }
    setBusy(true);
    try {
      const res = await signInWithPin(selectedUser.id, pin);
      if (res.ok) {
        onAuthenticated();
        return;
      }
      if (res.reason === 'no-pin') {
        setIsCreatingPin(true);
        setError(null);
      } else if (res.reason === 'locked' && res.lockedUntil) {
        setLockedUntil(res.lockedUntil);
        setError('الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة.');
      } else {
        setError(
          `رمز PIN غير صحيح — حاول مرة أخرى. (${MAX_FAILED_PIN_ATTEMPTS} محاولات خاطئة تقفل الحساب 15 دقيقة.)`
        );
      }
    } finally {
      setBusy(false);
      setPin('');
    }
  }

  const isLocked = lockedUntil !== null && lockedRemainingMs > 0;

  return (
    <div
      dir="rtl"
      lang="ar"
      className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center mx-auto text-teal-300 font-bold text-lg">
            {mode === 'locked' ? '🔒' : '⚕'}
          </div>
          <h1 className="text-lg font-bold">
            {mode === 'locked'
              ? 'الجلسة مقفلة'
              : 'تسجيل الدخول | ClinPharm Hospital'}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            {mode === 'locked'
              ? 'تم قفل الجلسة بسبب عدم النشاط. أدخل رمز PIN للمتابعة — بياناتك السريرية محفوظة كما هي.'
              : 'اختر حسابك وأدخل رمز PIN الخاص بك للمتابعة.'}
          </p>
        </div>

        {mode === 'signin' && (
          <div className="space-y-2">
            <label htmlFor="local-signin-user" className="text-xs font-bold text-slate-300">
              المستخدم / Clinician
            </label>
            <select
              id="local-signin-user"
              value={selectedUser?.id ?? ''}
              disabled={busy}
              onChange={e => setSelectedUserId(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
            >
              {users.map(u => {
                const userLocked = Boolean(
                  u.pinLockedUntil && u.pinLockedUntil > Date.now()
                );
                return (
                  <option key={u.id} value={u.id}>
                    {u.nameAr} — {u.titleAr}
                    {userLocked ? ' (مقفل)' : ''}
                  </option>
                );
              })}
            </select>
            {selectedUser && (
              <p className="text-[11px] text-slate-400">
                {selectedUser.nameEn} • {selectedUser.departmentWard}
              </p>
            )}
          </div>
        )}

        {mode === 'locked' && selectedUser && (
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <p className="text-sm font-bold">{selectedUser.nameAr}</p>
            <p className="text-[11px] text-slate-400">
              {selectedUser.nameEn} • {selectedUser.titleAr}
            </p>
          </div>
        )}

        {isLocked ? (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 text-center space-y-1">
            <p className="text-sm font-bold text-rose-200">
              الحساب مقفل مؤقتاً
            </p>
            <p className="text-xs text-rose-300">
              يُفتح القفل بعد: {formatRemainingLock(lockedRemainingMs)}
            </p>
            <p className="text-[11px] text-slate-400">
              إذا نسيت رمز PIN، اطلب من مدير النظام إعادة تعيينه.
            </p>
          </div>
        ) : (
          <form
            className="space-y-3"
            onSubmit={e => {
              e.preventDefault();
              void handleSubmit();
            }}
          >
            {needsPinCreation || isCreatingPin ? (
              <>
                {needsActivationCode ? (
                  <>
                    <p className="text-xs text-amber-300 bg-amber-950/50 border border-amber-800 rounded-xl p-3 leading-relaxed">
                      هذا الحساب بلا رمز PIN بعد، ولإنشاء رمز PIN يلزم رمز
                      تفعيل لمرة واحدة من مدير النظام — صالح 10 دقائق فقط.
                      أدخل الرمز أدناه ثم أنشئ رمز PIN جديداً (
                      {PIN_MIN_LENGTH}–{PIN_MAX_LENGTH} أرقام، ويُفضَّل 6
                      أرقام) — سيُطلب منك عند كل تسجيل دخول.
                    </p>
                    <div className="space-y-2">
                      <label
                        htmlFor="local-signin-activation-code"
                        className="text-xs font-bold text-slate-300"
                      >
                        رمز التفعيل (من مدير النظام)
                      </label>
                      <input
                        id="local-signin-activation-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={ACTIVATION_CODE_LENGTH}
                        value={activationCode}
                        disabled={busy}
                        onChange={e =>
                          setActivationCode(e.target.value.replace(/[^0-9]/g, ''))
                        }
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-slate-950 border border-amber-700 px-3 py-3 text-center text-lg tracking-[0.5em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
                      />
                      <p className="text-[11px] text-slate-400">
                        الرمز لمرة واحدة فقط وينتهي بعد 10 دقائق — لا تشاركه
                        مع أحد غير مدير النظام.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-amber-300 bg-amber-950/50 border border-amber-800 rounded-xl p-3 leading-relaxed">
                    هذا الحساب بلا رمز PIN بعد. أنشئ رمزاً جديداً (
                    {PIN_MIN_LENGTH}–{PIN_MAX_LENGTH} أرقام، ويُفضَّل 6
                    أرقام) — سيُطلب منك عند كل تسجيل دخول. هذا إعداد أول مرة
                    على هذا الجهاز (لا يوجد أي حساب برمز PIN بعد)، لذلك لا
                    يلزم رمز تفعيل.
                  </p>
                )}
                <div className="space-y-2">
                  <label htmlFor="local-signin-pin" className="text-xs font-bold text-slate-300">
                    رمز PIN الجديد
                  </label>
                  <input
                    id="local-signin-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={PIN_MAX_LENGTH}
                    value={pin}
                    disabled={busy}
                    onChange={e => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="••••••"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-3 text-center text-lg tracking-[0.5em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="local-signin-pin-confirm" className="text-xs font-bold text-slate-300">
                    تأكيد رمز PIN
                  </label>
                  <input
                    id="local-signin-pin-confirm"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={PIN_MAX_LENGTH}
                    value={confirmPin}
                    disabled={busy}
                    onChange={e => setConfirmPin(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="••••••"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-3 text-center text-lg tracking-[0.5em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <label htmlFor="local-signin-pin" className="text-xs font-bold text-slate-300">
                  رمز PIN
                </label>
                <input
                  id="local-signin-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  maxLength={PIN_MAX_LENGTH}
                  value={pin}
                  disabled={busy}
                  onChange={e => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="••••••"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-3 text-center text-lg tracking-[0.5em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                />
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={
                busy ||
                pin.length < PIN_MIN_LENGTH ||
                ((needsPinCreation || isCreatingPin) &&
                  needsActivationCode &&
                  activationCode.length !== ACTIVATION_CODE_LENGTH)
              }
              className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-black text-sm transition cursor-pointer"
            >
              {busy
                ? 'جارٍ التحقق...'
                : needsPinCreation || isCreatingPin
                  ? 'إنشاء رمز PIN وتسجيل الدخول'
                  : mode === 'locked'
                    ? 'إلغاء القفل'
                    : 'تسجيل الدخول'}
            </button>
          </form>
        )}

        {mode === 'locked' && (
          <button
            type="button"
            onClick={onSwitchUser}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold text-xs transition cursor-pointer"
          >
            تسجيل الدخول كمستخدم آخر (ينهي الجلسة الحالية)
          </button>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed text-center border-t border-slate-800 pt-3">
          بوابة محلية على هذا الجهاز فقط: رمز PIN يحمي الجلسة على هذا الجهاز
          ولا يُثبت الهوية لدى خادم — المصادقة الحقيقية من الخادم (D3) لم تُفعَّل
          بعد.
        </p>
      </div>
    </div>
  );
}
