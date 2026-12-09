import { beforeEach, describe, expect, it } from "vitest";
import {
  LOCAL_CACHE_KEYS,
  ensureCacheOwner,
  purgeLocalClinicalData,
} from "./localCache";

/**
 * Phase 1 (H2) logout-purge tests.
 *
 * Proves that signing out removes every local patient/clinical payload —
 * including the primary _v2 store from App.tsx, per-user unsynced archives,
 * the local session pointer and custom clinical reference notes — while
 * leaving unrelated app preferences alone.
 */

// Full Storage-like mock (unlike the minimal mock in supabase-local.test.ts,
// this one also implements key()/length so the archive prefix scan runs,
// exactly as real browser localStorage does).
class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  clear() {
    this.data.clear();
  }
  key(index: number) {
    return Array.from(this.data.keys())[index] ?? null;
  }
  get length() {
    return this.data.size;
  }
  keys() {
    return Array.from(this.data.keys());
  }
}

const CLINICAL_SEED: Record<string, string> = {
  // Primary in-app store (App.tsx STORAGE_KEYS) — the H2 leak.
  clinpharm_patients_v2: JSON.stringify([{ id: "p1", name: "Prev Clinician Patient" }]),
  clinpharm_interventions_v2: JSON.stringify([{ id: "i1", note: "dose adjusted" }]),
  clinpharm_discrepancies_v2: JSON.stringify([{ id: "d1", drug: "Warfarin" }]),
  // Legacy / cloud cache keys.
  "clinpharm-patient-drafts": '[{"id":"draft-1"}]',
  "clinpharm-cloud-patients": '[{"id":"cp-1"}]',
  "clinpharm-cloud-cases": '[{"id":"cc-1"}]',
  "clinpharm-cloud-interventions": '[{"id":"ci-1"}]',
  "clinpharm-cloud-reviews": '[{"id":"cr-1"}]',
  "clinpharm-sync-queue": '[{"id":"q-1"}]',
  "clinpharm-sync-conflicts": '[{"id":"cf-1"}]',
  // Custom clinical reference notes (clinicalReferences.ts).
  clinpharm_custom_reference_notes_v1: '[{"id":"custom-ref-1"}]',
  // Local pick-a-user session pointer (usersManager.ts).
  clinpharm_active_user_id_v1: "user-prev-clinician",
  // Cache-owner marker.
  "clinpharm-cache-owner": "user-prev-clinician",
};

// Unrelated app preferences — must survive the purge.
const PREFERENCE_SEED: Record<string, string> = {
  "clinpharm-navigation-collapsed": "true",
  clinpharm_topic_favorites_v1: '["heart-failure"]',
  clinpharm_topic_recents_v1: '["acs"]',
};

function seedClinical() {
  for (const [k, v] of Object.entries(CLINICAL_SEED)) localStorage.setItem(k, v);
}

function seedPreferences() {
  for (const [k, v] of Object.entries(PREFERENCE_SEED)) localStorage.setItem(k, v);
}

beforeEach(() => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage =
    new MemoryStorage();
});

describe("logout purge (Phase 1 H2)", () => {
  it("removes every fixed clinical key, including the _v2 primary store", () => {
    seedClinical();
    seedPreferences();
    purgeLocalClinicalData();
    for (const key of LOCAL_CACHE_KEYS) {
      expect(localStorage.getItem(key)).toBeNull();
    }
    expect(localStorage.getItem("clinpharm-cache-owner")).toBeNull();
    // Unrelated preferences survive.
    for (const [k, v] of Object.entries(PREFERENCE_SEED)) {
      expect(localStorage.getItem(k)).toBe(v);
    }
  });

  it("removes all per-user unsynced archives when no user is kept", () => {
    seedClinical();
    localStorage.setItem("clinpharm-unsynced-archive-user-a", '[{"id":"qa"}]');
    localStorage.setItem("clinpharm-unsynced-archive-user-b", '[{"id":"qb"}]');
    localStorage.setItem("clinpharm-unsynced-archive-offline-user", '[{"id":"qo"}]');
    purgeLocalClinicalData();
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-a")).toBeNull();
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-b")).toBeNull();
    expect(localStorage.getItem("clinpharm-unsynced-archive-offline-user")).toBeNull();
  });

  it("keeps the signing-out user's own archive, removes other users' archives", () => {
    seedClinical();
    localStorage.setItem(
      "clinpharm-unsynced-archive-user-prev",
      '[{"id":"pending-1"}]'
    );
    localStorage.setItem("clinpharm-unsynced-archive-user-other", '[{"id":"x"}]');
    purgeLocalClinicalData(undefined, { keepArchiveForUserId: "user-prev" });
    // Own pending work survives so signIn() can restore it.
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-prev")).not.toBeNull();
    // Another clinician's payloads are gone.
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-other")).toBeNull();
    // ...while the rest of the clinical data is still purged.
    expect(localStorage.getItem("clinpharm_patients_v2")).toBeNull();
    expect(localStorage.getItem("clinpharm_interventions_v2")).toBeNull();
    expect(localStorage.getItem("clinpharm_discrepancies_v2")).toBeNull();
    expect(localStorage.getItem("clinpharm_custom_reference_notes_v1")).toBeNull();
    expect(localStorage.getItem("clinpharm_active_user_id_v1")).toBeNull();
  });

  it("leaves NO patient data in localStorage after a full seeded purge", () => {
    seedClinical();
    seedPreferences();
    localStorage.setItem("clinpharm-unsynced-archive-user-a", '[{"id":"qa"}]');
    purgeLocalClinicalData();
    const remaining = (
      localStorage as unknown as MemoryStorage
    )
      .keys()
      .filter((k) => !Object.keys(PREFERENCE_SEED).includes(k));
    expect(remaining).toEqual([]);
  });

  it("wipes the previous owner's archive when a different user takes over the device", () => {
    expect(ensureCacheOwner("user-a")).toBe(false);
    localStorage.setItem("clinpharm-unsynced-archive-user-a", '[{"id":"qa"}]');
    localStorage.setItem("clinpharm-unsynced-archive-user-b", '[{"id":"qb"}]');
    localStorage.setItem("clinpharm_patients_v2", '[{"id":"p1"}]');
    expect(ensureCacheOwner("user-b")).toBe(true);
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-a")).toBeNull();
    // The incoming user's own archive is preserved for their restore.
    expect(localStorage.getItem("clinpharm-unsynced-archive-user-b")).not.toBeNull();
    expect(localStorage.getItem("clinpharm_patients_v2")).toBeNull();
  });

  it("still purges fixed keys with a minimal storage that cannot enumerate (backwards compat)", () => {
    // Same minimal shape as the mock in supabase-local.test.ts: no key()/length.
    const minimal = {
      data: new Map<string, string>(),
      getItem(key: string) {
        return this.data.has(key) ? this.data.get(key)! : null;
      },
      setItem(key: string, value: string) {
        this.data.set(key, String(value));
      },
      removeItem(key: string) {
        this.data.delete(key);
      },
    };
    minimal.setItem("clinpharm_patients_v2", '[{"id":"p1"}]');
    minimal.setItem("clinpharm_custom_reference_notes_v1", '[{"id":"r1"}]');
    expect(() => purgeLocalClinicalData(minimal)).not.toThrow();
    expect(minimal.getItem("clinpharm_patients_v2")).toBeNull();
    expect(minimal.getItem("clinpharm_custom_reference_notes_v1")).toBeNull();
  });
});
