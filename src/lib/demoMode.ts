/**
 * Demo mode gate (Phase 1 safety fix C3).
 *
 * The bundled mock patients/interventions/discrepancies in
 * `src/lib/mockData.ts` are synthetic fixtures (see docs/SYNTHETIC_DATA.md).
 * They must never be the production default: a fresh install starts with
 * empty lists, and the fixtures are only loaded when the user explicitly
 * enables demo mode. The flag lives in localStorage under
 * `clinpharm_demo_mode` ('1' = enabled) and is never synced.
 *
 * Seeding decision (used by App.tsx initializers):
 * - saved records exist  -> use them (real user data wins), except that
 *   when demo mode is OFF any record whose id exactly matches a bundled
 *   fixture id is stripped: a pre-fix install may already have persisted
 *   the fixtures, and real records never carry those ids (new patients get
 *   `pt-<timestamp>` ids). When demo mode is ON, saved records are used
 *   as-is.
 * - no saved records    -> demo mode ON loads the fixtures, OFF loads [].
 *
 * Toggling demo mode off removes fixture records by id and keeps every
 * other record, so a real patient added while demo mode was on survives.
 */

export const DEMO_MODE_STORAGE_KEY = 'clinpharm_demo_mode';
export const DEMO_MODE_ENABLED_VALUE = '1';

export type DemoModeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface DemoRecord {
  id: string;
}

function resolveStorage(storage?: DemoModeStorage): DemoModeStorage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return null;
}

/** True only when the explicit demo-mode flag is set to '1'. Absent/corrupt flag = off. */
export function isDemoModeEnabled(storage?: DemoModeStorage): boolean {
  try {
    return resolveStorage(storage)?.getItem(DEMO_MODE_STORAGE_KEY) === DEMO_MODE_ENABLED_VALUE;
  } catch {
    return false;
  }
}

export function setDemoModeEnabled(enabled: boolean, storage?: DemoModeStorage): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (enabled) store.setItem(DEMO_MODE_STORAGE_KEY, DEMO_MODE_ENABLED_VALUE);
    else store.removeItem(DEMO_MODE_STORAGE_KEY);
  } catch {
    // Storage unavailable (e.g. private mode): demo mode simply cannot persist.
  }
}

function demoIdSet<T extends DemoRecord>(demoRecords: readonly T[]): Set<string> {
  return new Set(demoRecords.map(r => r.id));
}

export function isDemoRecord<T extends DemoRecord>(
  record: T,
  demoRecords: readonly T[]
): boolean {
  return demoIdSet(demoRecords).has(record.id);
}

/** Add every fixture record that is not already present (by id), fixtures first. */
export function mergeDemoRecords<T extends DemoRecord>(
  current: readonly T[],
  demoRecords: readonly T[]
): T[] {
  const seen = new Set(current.map(r => r.id));
  return [...demoRecords.filter(r => !seen.has(r.id)), ...current];
}

/** Remove every record whose id matches a fixture id; all other records are kept. */
export function removeDemoRecords<T extends DemoRecord>(
  current: readonly T[],
  demoRecords: readonly T[]
): T[] {
  const demoIds = demoIdSet(demoRecords);
  return current.filter(r => !demoIds.has(r.id));
}

/**
 * Pure seeding decision, given the raw stored JSON (null = nothing saved).
 * Saved records win; with no saved records the fixtures load only in demo mode.
 */
export function resolveInitialRecords<T extends DemoRecord>(
  savedJson: string | null,
  demoRecords: readonly T[],
  demoModeEnabled: boolean
): T[] {
  if (savedJson !== null) {
    try {
      const parsed: unknown = JSON.parse(savedJson);
      if (Array.isArray(parsed)) {
        const records = parsed as T[];
        return demoModeEnabled ? records : removeDemoRecords(records, demoRecords);
      }
    } catch {
      // Corrupt stored JSON: fall through to the no-saved-records branch.
    }
  }
  return demoModeEnabled ? [...demoRecords] : [];
}

export function loadInitialRecords<T extends DemoRecord>(
  storageKey: string,
  demoRecords: readonly T[],
  options?: { demoModeEnabled?: boolean; storage?: DemoModeStorage }
): T[] {
  const demoModeEnabled =
    options?.demoModeEnabled ?? isDemoModeEnabled(options?.storage);
  let savedJson: string | null = null;
  try {
    savedJson = resolveStorage(options?.storage)?.getItem(storageKey) ?? null;
  } catch {
    savedJson = null;
  }
  return resolveInitialRecords(savedJson, demoRecords, demoModeEnabled);
}
