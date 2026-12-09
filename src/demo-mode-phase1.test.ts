/**
 * Phase 1 safety fix C3 — demo mode gate.
 *
 * Proves the seeding decision in src/lib/demoMode.ts (used by App.tsx):
 * a fresh install without demo mode seeds ZERO patients/interventions/
 * discrepancies, and enabling demo mode loads the bundled mock fixtures.
 * Uses clearly generic in-test records for "real" user data; the only
 * realistic-looking records referenced are the existing fixtures, imported
 * to assert they load (and are stripped) exactly as specified.
 */
import { describe, expect, it } from 'vitest';
import {
  INITIAL_DISCREPANCIES,
  INITIAL_INTERVENTIONS,
  INITIAL_PATIENTS
} from './lib/mockData';
import {
  DEMO_MODE_STORAGE_KEY,
  isDemoModeEnabled,
  loadInitialRecords,
  mergeDemoRecords,
  removeDemoRecords,
  resolveInitialRecords,
  setDemoModeEnabled
} from './lib/demoMode';

type FakeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function fakeStorage(initial: Record<string, string> = {}): FakeStorage & {
  store: Record<string, string>;
} {
  const store = { ...initial };
  return {
    store,
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    }
  };
}

const REAL_PATIENT = {
  id: 'pt-1780000000000',
  mrn: 'REAL-1',
  name: 'Synthetic Patient A'
};

describe('demo mode flag', () => {
  it('is off when the flag is absent, and round-trips through setDemoModeEnabled', () => {
    const storage = fakeStorage();
    expect(isDemoModeEnabled(storage)).toBe(false);
    setDemoModeEnabled(true, storage);
    expect(storage.store[DEMO_MODE_STORAGE_KEY]).toBe('1');
    expect(isDemoModeEnabled(storage)).toBe(true);
    setDemoModeEnabled(false, storage);
    expect(DEMO_MODE_STORAGE_KEY in storage.store).toBe(false);
    expect(isDemoModeEnabled(storage)).toBe(false);
  });

  it('treats any value other than "1" as off', () => {
    expect(isDemoModeEnabled(fakeStorage({ [DEMO_MODE_STORAGE_KEY]: 'true' }))).toBe(false);
    expect(isDemoModeEnabled(fakeStorage({ [DEMO_MODE_STORAGE_KEY]: '0' }))).toBe(false);
  });
});

describe('fresh install seeding (C3)', () => {
  it('seeds ZERO patients, interventions and discrepancies without demo mode', () => {
    const storage = fakeStorage();
    expect(loadInitialRecords('clinpharm_patients_v2', INITIAL_PATIENTS, { storage })).toEqual([]);
    expect(
      loadInitialRecords('clinpharm_interventions_v2', INITIAL_INTERVENTIONS, { storage })
    ).toEqual([]);
    expect(
      loadInitialRecords('clinpharm_discrepancies_v2', INITIAL_DISCREPANCIES, { storage })
    ).toEqual([]);
    expect(
      resolveInitialRecords(null, INITIAL_PATIENTS, false)
    ).toEqual([]);
  });

  it('loads the mock patients, interventions and discrepancies with demo mode on', () => {
    const storage = fakeStorage({ [DEMO_MODE_STORAGE_KEY]: '1' });
    const patients = loadInitialRecords('clinpharm_patients_v2', INITIAL_PATIENTS, { storage });
    expect(patients.length).toBe(INITIAL_PATIENTS.length);
    expect(patients.length).toBeGreaterThan(0);
    expect(patients.map(p => p.id)).toEqual(INITIAL_PATIENTS.map(p => p.id));
    expect(
      loadInitialRecords('clinpharm_interventions_v2', INITIAL_INTERVENTIONS, { storage })
    ).toEqual(INITIAL_INTERVENTIONS);
    expect(
      loadInitialRecords('clinpharm_discrepancies_v2', INITIAL_DISCREPANCIES, { storage })
    ).toEqual(INITIAL_DISCREPANCIES);
  });

  it('falls back to empty (not fixtures) when saved JSON is corrupt and demo mode is off', () => {
    expect(resolveInitialRecords('not-json{', INITIAL_PATIENTS, false)).toEqual([]);
    expect(resolveInitialRecords('not-json{', INITIAL_PATIENTS, true)).toEqual(INITIAL_PATIENTS);
  });
});

describe('saved records and legacy persisted fixtures', () => {
  it('saved real records win over demo mode and are returned untouched', () => {
    const saved = JSON.stringify([REAL_PATIENT]);
    expect(resolveInitialRecords(saved, INITIAL_PATIENTS, true)).toEqual([REAL_PATIENT]);
    expect(resolveInitialRecords(saved, INITIAL_PATIENTS, false)).toEqual([REAL_PATIENT]);
  });

  it('legacy persisted fixture ids are stripped when demo mode is off, kept when on', () => {
    const saved = JSON.stringify([INITIAL_PATIENTS[0], REAL_PATIENT]);
    expect(resolveInitialRecords(saved, INITIAL_PATIENTS, false)).toEqual([REAL_PATIENT]);
    expect(resolveInitialRecords(saved, INITIAL_PATIENTS, true)).toEqual([
      INITIAL_PATIENTS[0],
      REAL_PATIENT
    ]);
  });
});

describe('toggling demo mode', () => {
  it('mergeDemoRecords loads fixtures without duplicating ones already present', () => {
    expect(mergeDemoRecords([], INITIAL_PATIENTS)).toEqual(INITIAL_PATIENTS);
    const merged = mergeDemoRecords([INITIAL_PATIENTS[0], REAL_PATIENT], INITIAL_PATIENTS);
    expect(merged.filter(p => p.id === INITIAL_PATIENTS[0].id)).toHaveLength(1);
    expect(merged).toContainEqual(REAL_PATIENT);
    expect(merged.length).toBe(INITIAL_PATIENTS.length + 1);
  });

  it('removeDemoRecords removes only fixture ids and keeps real records', () => {
    const mixed = [INITIAL_PATIENTS[0], REAL_PATIENT, INITIAL_PATIENTS[1]];
    expect(removeDemoRecords(mixed, INITIAL_PATIENTS)).toEqual([REAL_PATIENT]);
    expect(removeDemoRecords([REAL_PATIENT], INITIAL_PATIENTS)).toEqual([REAL_PATIENT]);
  });
});
