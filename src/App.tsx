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
  getSyncedFullBooksSync,
  hydrateSyncedFullBooks
} from './lib/fullBook/fullBookIdb';
import { syncAllServerPreindexedBooks } from './lib/fullBook/fullBookEngine';

const STORAGE_KEYS = {
  PATIENTS: 'clinpharm_patients_v2',
  INTERVENTIONS: 'clinpharm_interventions_v2',
  DISCREPANCIES: 'clinpharm_discrepancies_v2'
};

export default function App() {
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
    if (!authSnapshot.authed || authSnapshot.locked) return;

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
  }, [authSnapshot.authed, authSnapshot.locked]);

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

    if (typeof window !== 'undefined') {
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
  }, []);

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
