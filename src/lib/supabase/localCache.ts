import type { CloudPatient, ClinicalCaseRecord, InterventionRecord, MedicationReviewRecord } from "./types";

/**
 * Local (browser/WebView) cache hygiene & user-isolated clinical storage.
 *
 * Patient-related data is cached in localStorage for offline use. On shared
 * hospital devices that cache must never survive a sign-out un-isolated or leak into
 * another account's session.
 */
export const LOCAL_CACHE_KEYS = [
  "clinpharm-patient-drafts",
  "clinpharm-cloud-patients",
  "clinpharm-cloud-cases",
  "clinpharm-cloud-interventions",
  "clinpharm-cloud-reviews",
  "clinpharm-sync-queue",
  "clinpharm-sync-conflicts",
  // Primary in-app store (App.tsx STORAGE_KEYS): the patient list the app
  // loads at launch and persists on every change. Previously NOT purged, so
  // the next user on a shared device reopened the previous clinician's
  // full patient list (Phase 1 finding H2).
  "clinpharm_patients_v2",
  "clinpharm_interventions_v2",
  "clinpharm_discrepancies_v2",
  // User-authored clinical reference notes (clinicalReferences.ts
  // CUSTOM_REF_STORAGE_KEY).
  "clinpharm_custom_reference_notes_v1",
  // Phase 2 (H1) I-PASS shift-handover items (handover.ts
  // HANDOVER_STORAGE_KEY). Purged at logout like the other clinical stores
  // (the server holds the record; see Model A in handover.ts).
  "clinpharm-handovers-v1",
  // Local pick-a-user session pointer (usersManager.ts
  // STORAGE_ACTIVE_USER_KEY). Deliberately NOT included here:
  // `clinpharm_hospital_users_v1` (local account directory = auth model)
  // and `clinpharm_system_audit_logs_v1` (audit trail must survive logout).
  "clinpharm_active_user_id_v1",
] as const;

// Mirrors ARCHIVE_PREFIX in syncQueue.ts (not exported there):
// per-user compartment for unsynced items archived at sign-out.
const ARCHIVE_PREFIX = "clinpharm-unsynced-archive-";

const OWNER_KEY = "clinpharm-cache-owner";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem"> & {
  // Optional: only real Storage (browser/jsdom) supports enumeration.
  // Minimal mocks (e.g. existing unit tests) omit these; the archive scan
  // is then skipped rather than crashing.
  key?: (index: number) => string | null;
  length?: number;
};

const defaultStorage = (): StorageLike | null =>
  typeof localStorage === "undefined" ? null : localStorage;

export interface PurgeOptions {
  /**
   * User id whose unsynced archive is preserved. Every other user's
   * `clinpharm-unsynced-archive-<userId>` key is removed.
   *
   * Rationale: signOut() archives the signing-out user's pending items into
   * their own archive compartment moments before purging, so that signIn()
   * can restore them (syncQueue.restoreArchive). Wiping that archive in the
   * same sign-out would silently destroy unsynced clinical work — exactly
   * what the Safe Sign-Out Policy exists to prevent. Archives of OTHER
   * users are still removed, so no previous clinician's payloads survive
   * on a shared device. Omit to remove all archives (e.g. owner change
   * where the incoming user is unknown).
   */
  keepArchiveForUserId?: string;
}

export function purgeLocalClinicalData(
  storage: StorageLike | null = defaultStorage(),
  options: PurgeOptions = {}
) {
  if (!storage) return;
  for (const key of LOCAL_CACHE_KEYS) storage.removeItem(key);
  storage.removeItem(OWNER_KEY);
  // Per-user unsynced archives: remove every archive except (when given)
  // the archive of the user the purge is being performed for.
  if (typeof storage.key === "function" && typeof storage.length === "number") {
    const keepKey = options.keepArchiveForUserId
      ? `${ARCHIVE_PREFIX}${options.keepArchiveForUserId}`
      : null;
    const doomed: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(ARCHIVE_PREFIX) && k !== keepKey) doomed.push(k);
    }
    // Collect first, then remove: removing during iteration shifts indices.
    for (const k of doomed) storage.removeItem(k);
  }
}

/**
 * Binds the cache to the signed-in user. If the cache belonged to someone else
 * it is wiped first. Returns true when a purge happened.
 */
export function ensureCacheOwner(
  userId: string,
  storage: StorageLike | null = defaultStorage()
): boolean {
  if (!storage) return false;
  const current = storage.getItem(OWNER_KEY);
  let purged = false;
  if (current && current !== userId) {
    // Wipe the previous owner's cache, including their unsynced archive,
    // but preserve the incoming user's own archive so their pending items
    // can still be restored at sign-in.
    purgeLocalClinicalData(storage, { keepArchiveForUserId: userId });
    purged = true;
  }
  storage.setItem(OWNER_KEY, userId);
  return purged;
}

const KEYS = {
  PATIENTS: "clinpharm-cloud-patients",
  CASES: "clinpharm-cloud-cases",
  INTERVENTIONS: "clinpharm-cloud-interventions",
  REVIEWS: "clinpharm-cloud-reviews",
};

export const localCache = {
  patients: {
    get(): CloudPatient[] {
      try {
        return JSON.parse(defaultStorage()?.getItem(KEYS.PATIENTS) || "[]");
      } catch {
        return [];
      }
    },
    set(items: CloudPatient[]) {
      try {
        defaultStorage()?.setItem(KEYS.PATIENTS, JSON.stringify(items));
      } catch (err) {
        console.error("localCache patients write error", err);
      }
    },
  },

  cases: {
    get(): ClinicalCaseRecord[] {
      try {
        return JSON.parse(defaultStorage()?.getItem(KEYS.CASES) || "[]");
      } catch {
        return [];
      }
    },
    set(items: ClinicalCaseRecord[]) {
      try {
        defaultStorage()?.setItem(KEYS.CASES, JSON.stringify(items));
      } catch (err) {
        console.error("localCache cases write error", err);
      }
    },
  },

  interventions: {
    get(): InterventionRecord[] {
      try {
        return JSON.parse(defaultStorage()?.getItem(KEYS.INTERVENTIONS) || "[]");
      } catch {
        return [];
      }
    },
    set(items: InterventionRecord[]) {
      try {
        defaultStorage()?.setItem(KEYS.INTERVENTIONS, JSON.stringify(items));
      } catch (err) {
        console.error("localCache interventions write error", err);
      }
    },
  },

  reviews: {
    get(): MedicationReviewRecord[] {
      try {
        return JSON.parse(defaultStorage()?.getItem(KEYS.REVIEWS) || "[]");
      } catch {
        return [];
      }
    },
    set(items: MedicationReviewRecord[]) {
      try {
        defaultStorage()?.setItem(KEYS.REVIEWS, JSON.stringify(items));
      } catch (err) {
        console.error("localCache reviews write error", err);
      }
    },
  },

  clearAll() {
    purgeLocalClinicalData();
  },
};
