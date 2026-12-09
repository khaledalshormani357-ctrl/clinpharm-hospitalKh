import { useState, useEffect } from 'react';
import {
  Patient,
  ClinicalIntervention,
  ReconciliationDiscrepancy,
  Medication,
  InterventionStatus,
  LabResult
} from './types/clinical';
import { INITIAL_PATIENTS, INITIAL_INTERVENTIONS, INITIAL_DISCREPANCIES } from './lib/mockData';
import {
  isDemoModeEnabled,
  loadInitialRecords,
  mergeDemoRecords,
  removeDemoRecords,
  setDemoModeEnabled
} from './lib/demoMode';
import { DashboardLayout } from './components/DashboardLayout';
import { LocalSignIn } from './components/LocalSignIn';
import {
  getSessionClinician,
  getSessionStartedAt,
  isAuthenticated,
  isSessionLocked,
  lockSession,
  subscribeLocalAuthChange,
  IDLE_LOCK_MS,
  IDLE_LOGOUT_MS,
  SHIFT_MAX_MS,
  type SessionClinician,
} from './lib/localAuth';
import { authService } from './lib/supabase/auth';
import {
  googleSignIn,
  postBridgeResultToOpener,
  validateBridgeCallerOrigin
} from './lib/googleDrive/googleDriveAuth';
import {
  getSyncedFullBooksSync,
  hydrateSyncedFullBooks
} from './lib/googleDrive/fullBookIdb';
import { syncAllServerPreindexedBooks } from './lib/googleDrive/fullBookEngine';

const STORAGE_KEYS = {
  PATIENTS: 'clinpharm_patients_v2',
  INTERVENTIONS: 'clinpharm_interventions_v2',
  DISCREPANCIES: 'clinpharm_discrepancies_v2'
};

export function DriveOAuthBridgeView() {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const rawCaller = searchParams.get('caller');
  const stateParam = searchParams.get('state') || undefined;
  const validatedCallerOrigin = validateBridgeCallerOrigin(rawCaller);
  const hasOpener = typeof window !== 'undefined' && Boolean(window.opener);

  const [status, setStatus] = useState<'ready' | 'signing_in' | 'done' | 'error'>(() =>
    !validatedCallerOrigin || !hasOpener ? 'error' : 'ready'
  );
  const [errorText, setErrorText] = useState<string>(() => {
    if (!validatedCallerOrigin) {
      return 'رفض أمني: أصل النافذة المستدعية (caller) غير صالح أو غير مصرح به. / Security error: caller origin is invalid or unauthorized.';
    }
    if (!hasOpener) {
      return 'النافذة الأصلية للتطبيق (window.opener) غير متاحة. يرجى فتح تسجيل الدخول من داخل نافذة التطبيق مباشرةً.';
    }
    return '';
  });

  const startAuth = async () => {
    if (!validatedCallerOrigin) {
      setStatus('error');
      setErrorText(
        'رفض أمني: أصل النافذة المستدعية (caller) غير صالح أو غير مصرح به. / Security error: caller origin is invalid or unauthorized.'
      );
      return;
    }

    setStatus('signing_in');
    setErrorText('');
    try {
      const res = await googleSignIn();
      if (res?.accessToken) {
        const postResult = postBridgeResultToOpener(window.opener, rawCaller, {
          type: 'CLINPHARM_DRIVE_OAUTH_SUCCESS',
          accessToken: res.accessToken,
          state: stateParam
        });

        if (!postResult.ok) {
          setStatus('error');
          setErrorText(postResult.error || 'Failed to return authorization to parent window.');
          return;
        }

        setStatus('done');
        setTimeout(() => {
          window.close();
        }, 500);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed';
      setStatus('error');
      setErrorText(msg);
      if (validatedCallerOrigin && window.opener) {
        postBridgeResultToOpener(window.opener, rawCaller, {
          type: 'CLINPHARM_DRIVE_OAUTH_ERROR',
          error: msg,
          state: stateParam
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center mx-auto text-teal-300 font-bold text-lg">
          G
        </div>
        <h1 className="text-base font-bold">
          ربط حساب Google Drive | ClinPharm Hospital
        </h1>
        <p className="text-xs text-slate-300 leading-relaxed">
          اضغط على الزر أدناه لتأكيد ربط حساب Google Drive عبر النطاق الموثق وإرسال التصريح تلقائياً إلى نافذة التطبيق.
        </p>

        {validatedCallerOrigin && (
          <div className="text-[11px] text-slate-400 font-mono bg-slate-950/60 border border-slate-800 rounded-lg py-1.5 px-2.5 truncate">
            Origin: {validatedCallerOrigin}
          </div>
        )}

        {status === 'error' && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs">
            {errorText}
          </div>
        )}

        {status === 'done' ? (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-bold">
            ✓ تم الاتصال بنجاح! جاري إغلاق النافذة...
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void startAuth()}
            disabled={status === 'signing_in' || !validatedCallerOrigin || !hasOpener}
            className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm transition cursor-pointer"
          >
            {status === 'signing_in'
              ? 'جاري فتح نافذة Google...'
              : 'متابعة تسجيل الدخول بحساب Google'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const isOAuthBridge =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('drive_oauth_bridge') === '1';

  // Phase 2 (H1) local-auth gate: no session → sign-in screen; locked
  // session → lock screen; only an authenticated, unlocked session reaches
  // the DashboardLayout. The OAuth bridge flow bypasses the gate.
  const [authSnapshot, setAuthSnapshot] = useState<{
    authed: boolean;
    session: SessionClinician | null;
    locked: boolean;
  }>(() => ({
    authed: isAuthenticated(),
    session: getSessionClinician(),
    locked: isSessionLocked(),
  }));

  const refreshAuth = () => {
    setAuthSnapshot({
      authed: isAuthenticated(),
      session: getSessionClinician(),
      locked: isSessionLocked(),
    });
  };

  useEffect(() => subscribeLocalAuthChange(refreshAuth), []);

  // Idle timers (Phase 2, H1): idle lock after 90 s, full Model A
  // auto-logout (archive + wipe) after 8 min idle, forced sign-out at
  // shift end (12 h from sign-in). Timers live here at the top level so
  // they survive tab changes. A lock preserves in-memory clinical state;
  // a logout drops it via page reload (see `handleAutoLogout`).
  useEffect(() => {
    if (isOAuthBridge || !authSnapshot.authed || authSnapshot.locked) return;

    const handleAutoLogout = async () => {
      await authService.signOut({ force: true });
      window.location.reload();
    };

    let lockTimer: number | undefined;
    let logoutTimer: number | undefined;
    let shiftTimer: number | undefined;
    let lastActivity = Date.now();
    let hiddenAt: number | null = null;

    const resetIdleTimers = () => {
      lastActivity = Date.now();
      window.clearTimeout(lockTimer);
      window.clearTimeout(logoutTimer);
      lockTimer = window.setTimeout(() => {
        lockSession();
      }, IDLE_LOCK_MS);
      logoutTimer = window.setTimeout(() => {
        void handleAutoLogout();
      }, IDLE_LOGOUT_MS);
    };

    const onActivity = () => resetIdleTimers();
    const onVisibilityChange = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        // Lock on hide only if already idle > 60 s; otherwise just record
        // the timestamp and let the normal timers decide on return.
        if (Date.now() - lastActivity > 60_000) lockSession();
      } else if (hiddenAt !== null) {
        hiddenAt = null;
        if (Date.now() - lastActivity > IDLE_LOCK_MS) lockSession();
        else resetIdleTimers();
      }
    };

    const startedAt = getSessionStartedAt();
    if (startedAt !== null) {
      const remaining = startedAt + SHIFT_MAX_MS - Date.now();
      shiftTimer = window.setTimeout(() => {
        void handleAutoLogout();
      }, Math.max(0, remaining));
    }

    resetIdleTimers();
    const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    activityEvents.forEach(ev =>
      window.addEventListener(ev, onActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(lockTimer);
      window.clearTimeout(logoutTimer);
      window.clearTimeout(shiftTimer);
      activityEvents.forEach(ev => window.removeEventListener(ev, onActivity));
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isOAuthBridge, authSnapshot.authed, authSnapshot.locked]);

  // "Sign in as a different user" from the lock screen: full Model A
  // sign-out first (archive + wipe), then reload to the sign-in screen.
  const handleSwitchUserFromLock = async () => {
    await authService.signOut({ force: true });
    window.location.reload();
  };

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then(regs => {
          for (const reg of regs) {
            void reg.update();
          }
        })
        .catch(() => {});
    }

    if (!isOAuthBridge && typeof window !== 'undefined') {
      void (async () => {
        try {
          await hydrateSyncedFullBooks();
          const current = getSyncedFullBooksSync();
          const verifiedCount = current.filter(
            b =>
              b.processingStatus === 'verified_complete' &&
              b.sourceType !== 'embedded_synthetic'
          ).length;
          const dipiro = current.find(b => b.bookId === 'dipiro-13th-ed');
          const stockley = current.find(b => b.bookId === 'stockleys-drug-interactions');
          const needsRefresh =
            verifiedCount < 6 ||
            !dipiro ||
            (dipiro.totalCharacters || 0) < 5_000_000 ||
            (dipiro.chapters?.[0]?.sections?.[0]?.body?.trim()?.length || 0) < 80 ||
            !stockley ||
            (stockley.chapters?.[0]?.sections?.[0]?.body?.trim()?.length || 0) < 80;
          if (needsRefresh) {
            await syncAllServerPreindexedBooks(undefined, { forceReload: true });
          }
        } catch {
          // ignore background vault sync errors
        }
      })();
    }
  }, [isOAuthBridge]);

  // Demo mode (Phase 1 fix C3): the bundled mock patients are synthetic
  // fixtures, loaded only when the user explicitly enables demo mode via
  // the `clinpharm_demo_mode` localStorage flag. A fresh install without
  // demo mode starts with empty lists — never with realistic mock patients.
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeEnabled());

  const [patients, setPatients] = useState<Patient[]>(() =>
    loadInitialRecords(STORAGE_KEYS.PATIENTS, INITIAL_PATIENTS, { demoModeEnabled: demoMode })
  );

  const [interventions, setInterventions] = useState<ClinicalIntervention[]>(() =>
    loadInitialRecords(STORAGE_KEYS.INTERVENTIONS, INITIAL_INTERVENTIONS, { demoModeEnabled: demoMode })
  );

  const [discrepancies, setDiscrepancies] = useState<ReconciliationDiscrepancy[]>(() =>
    loadInitialRecords(STORAGE_KEYS.DISCREPANCIES, INITIAL_DISCREPANCIES, { demoModeEnabled: demoMode })
  );

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
    } catch {}
  }, [patients]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INTERVENTIONS, JSON.stringify(interventions));
    } catch {}
  }, [interventions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DISCREPANCIES, JSON.stringify(discrepancies));
    } catch {}
  }, [discrepancies]);

  if (isOAuthBridge) {
    return <DriveOAuthBridgeView />;
  }

  // Phase 2 (H1) local-auth gate.
  if (!authSnapshot.session) {
    return (
      <LocalSignIn
        mode="signin"
        onAuthenticated={refreshAuth}
        onSwitchUser={refreshAuth}
      />
    );
  }
  if (authSnapshot.locked) {
    return (
      <LocalSignIn
        mode="locked"
        lockedUser={authSnapshot.session}
        onAuthenticated={refreshAuth}
        onSwitchUser={() => void handleSwitchUserFromLock()}
      />
    );
  }

  // Handlers
  const handleToggleDemoMode = (enabled: boolean) => {
    setDemoModeEnabled(enabled);
    setDemoMode(enabled);
    if (enabled) {
      // Load the synthetic fixtures alongside any real records already present.
      setPatients(prev => mergeDemoRecords(prev, INITIAL_PATIENTS));
      setInterventions(prev => mergeDemoRecords(prev, INITIAL_INTERVENTIONS));
      setDiscrepancies(prev => mergeDemoRecords(prev, INITIAL_DISCREPANCIES));
    } else {
      // Remove only the fixture records (by id); real records are kept.
      setPatients(prev => removeDemoRecords(prev, INITIAL_PATIENTS));
      setInterventions(prev => removeDemoRecords(prev, INITIAL_INTERVENTIONS));
      setDiscrepancies(prev => removeDemoRecords(prev, INITIAL_DISCREPANCIES));
    }
  };

  const handleAddPatient = (newPatient: Patient) => {
    setPatients(prev => [newPatient, ...prev]);
  };

  const handleAddMedication = (patientId: string, med: Medication) => {
    setPatients(prev =>
      prev.map(p => {
        if (p.id === patientId) {
          return {
            ...p,
            activeMedications: [...p.activeMedications, med]
          };
        }
        return p;
      })
    );
  };

  const handleUpdatePatientLabs = (patientId: string, updatedLabs: LabResult) => {
    setPatients(prev =>
      prev.map(p => {
        if (p.id === patientId) {
          return {
            ...p,
            labs: updatedLabs
          };
        }
        return p;
      })
    );
  };

  const handleAddIntervention = (newInt: ClinicalIntervention) => {
    setInterventions(prev => [newInt, ...prev]);
  };

  const handleUpdateInterventionStatus = (
    id: string,
    status: InterventionStatus,
    feedback?: string
  ) => {
    setInterventions(prev =>
      prev.map(item => {
        if (item.id === id) {
          return {
            ...item,
            status,
            physicianFeedback: feedback || item.physicianFeedback,
            resolvedAt: new Date().toLocaleString(),
            // Phase 2 (H1): a status change is a new version of the record,
            // never a silent overwrite — stamp when it changed.
            updatedAt: new Date().toISOString()
          };
        }
        return item;
      })
    );
  };

  const handleAddDiscrepancy = (disc: ReconciliationDiscrepancy) => {
    setDiscrepancies(prev => [disc, ...prev]);
  };

  const handleResolveDiscrepancy = (id: string, action: string) => {
    setDiscrepancies(prev =>
      prev.map(item => {
        if (item.id === id) {
          return {
            ...item,
            clarificationStatus: 'resolved',
            pharmacistAction: action
          };
        }
        return item;
      })
    );
  };

  return (
    <DashboardLayout
      patients={patients}
      interventions={interventions}
      discrepancies={discrepancies}
      demoMode={demoMode}
      demoPatientIds={new Set(INITIAL_PATIENTS.map(p => p.id))}
      onToggleDemoMode={handleToggleDemoMode}
      onAddPatient={handleAddPatient}
      onAddMedication={handleAddMedication}
      onUpdatePatientLabs={handleUpdatePatientLabs}
      onAddIntervention={handleAddIntervention}
      onUpdateInterventionStatus={handleUpdateInterventionStatus}
      onAddDiscrepancy={handleAddDiscrepancy}
      onResolveDiscrepancy={handleResolveDiscrepancy}
    />
  );
}
