import { supabase } from "./client";
import { syncQueue } from "./syncQueue";
import { purgeLocalClinicalData } from "./localCache";
import {
  getSessionClinician,
  signOutLocal,
} from "../localAuth";
import { appendSystemAuditLog } from "../usersManager";

export const MIN_PASSWORD_LENGTH = 12;

export function resetPasswordRedirect(origin: string) {
  return `${origin}/reset-password`;
}

export function hasRestoredSession(
  session: { user?: { id?: string } } | null | undefined
) {
  return Boolean(session?.user?.id);
}

export interface SignOutOptions {
  force?: boolean;
  archivePending?: boolean;
}

export const authService = {
  async signUp(email: string, password: string, displayName?: string) {
    if (!supabase) throw new Error("Supabase is not configured");
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: displayName } },
    });
  },

  async signIn(email: string, password: string) {
    if (!supabase) throw new Error("Supabase is not configured");
    const res = await supabase.auth.signInWithPassword({ email, password });
    if (res.data?.user?.id) {
      // Restore any archived unsynced items from previous sessions of this user
      syncQueue.restoreArchive(res.data.user.id);
    }
    return res;
  },

  /**
   * Safe Sign-Out Policy — Model A (Phase 2, H1):
   * 1. Checks if unsynced clinical items exist in syncQueue.
   * 2. If pending items exist and `force` is not true, intercepts sign-out and returns
   *    `{ hasPending: true, pendingCount, requiresConfirmation: true }` so the UI can warn the user,
   *    attempt sync first, or export/archive safely.
   * 3. Attempts sync first. There is NO live sync executor wired today, so
   *    the flush can only fail honestly: its executor throws, items stay
   *    queued, and the result records `syncSucceeded: false` — sync is
   *    NEVER reported as done when it was not. With no Supabase client at
   *    all the attempt is recorded as skipped-offline.
   * 4. Archives pending items into a user-isolated compartment
   *    (`clinpharm-unsynced-archive-${userId}`) before invoking
   *    `purgeLocalClinicalData()`, protecting shared devices while
   *    preventing silent data destruction. The purge preserves the
   *    signing-out user's own archive (so signIn can restore it) and
   *    removes every other user's archive. Unsynced work is NEVER
   *    silently deleted and NEVER re-attributed to another clinician.
   * 5. Clears the local PIN session (`signOutLocal`) and writes audit
   *    entries for the sign-out and for any unsynced items preserved.
   *    The audit entries are written BEFORE the session is cleared so
   *    the actor resolves from the session.
   *
   * NOTE: this only drops the browser/session state. Callers that hold
   * clinical data in memory (e.g. `App`) must reload the page after a
   * successful sign-out, otherwise the in-memory lists would be
   * re-persisted on the next render.
   */
  async signOut(options: SignOutOptions = {}) {
    const hasPending = syncQueue.hasPendingSync() || syncQueue.list().length > 0;
    if (hasPending && !options.force) {
      return {
        error: null,
        hasPending: true,
        pendingCount: syncQueue.list().length,
        requiresConfirmation: true,
      };
    }

    // Model A identity: the local PIN session is authoritative while
    // Supabase is unconfigured; fall back to the Supabase session if one
    // exists.
    let userId: string | undefined = getSessionClinician()?.userId;
    if (!userId && supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        userId = data?.session?.user?.id;
      } catch {
        // Ignore session fetch error during offline sign-out
      }
    }
    const archiveUserId = userId || "offline-user";

    // (b) Attempt sync first — honestly. No live sync executor exists
    // today, so a flush with a throwing executor leaves every item queued
    // for the archive step below. Review item 7: this is a pre-archive
    // probe with a KNOWN-ABSENT executor, not a real sync retry, so its
    // failure must NOT burn attempts toward MAX_SYNC_ATTEMPTS
    // (`{ countAttempts: false }` records the failure in `lastError`
    // without incrementing `attempts`). The outcome is still reported
    // honestly below (`syncSucceeded: false`).
    let syncAttempted = false;
    let syncSucceeded = false;
    let syncSkippedOffline = false;
    if (supabase && syncQueue.list().length > 0) {
      syncAttempted = true;
      const remaining = await syncQueue.flush(
        async () => {
          throw new Error("No live sync executor configured — sync unavailable");
        },
        { countAttempts: false }
      );
      syncSucceeded = remaining.length === 0;
    } else if (!supabase) {
      syncSkippedOffline = true;
    }

    let archivedCount = 0;
    try {
      if (options.archivePending ?? true) {
        const archived = syncQueue.archiveAndClear(archiveUserId);
        archivedCount = archived.archivedCount;
      } else {
        syncQueue.clear();
      }

      // (e) Audit BEFORE clearing the session, so the actor resolves.
      const actorName =
        getSessionClinician()?.nameAr ?? userId ?? "offline-user";
      appendSystemAuditLog(
        `تسجيل خروج: ${actorName} — تمت أرشفة ${archivedCount} عنصراً غير متزامن في الأرشيف الخاص بالمستخدم${
          syncSkippedOffline ? ' (تم تخطي المزامنة — لا يوجد اتصال بالخادم)' : ''
        }${syncAttempted && !syncSucceeded ? ' (تعذّرت المزامنة — لا يوجد منفّذ مزامنة حي)' : ''}`,
        `Signed out: ${actorName} — archived ${archivedCount} unsynced item(s) into the per-author outbox${
          syncSkippedOffline ? ' (sync skipped — offline)' : ''
        }${syncAttempted && !syncSucceeded ? ' (sync failed — no live sync executor)' : ''}`,
        "AUTH"
      );
      if (archivedCount > 0) {
        appendSystemAuditLog(
          `تم الحفاظ على ${archivedCount} عنصراً غير متزامن في أرشيف ${actorName} لاستعادتها عند تسجيل الدخول التالي`,
          `Preserved ${archivedCount} unsynced item(s) in ${actorName}'s archive for restore at next sign-in`,
          "AUTH"
        );
      }
      signOutLocal({ skipAudit: true });

      if (!supabase) {
        return {
          error: null,
          hasPending: false,
          archivedCount,
          syncAttempted,
          syncSucceeded,
          syncSkippedOffline,
        };
      }
      const res = await supabase.auth.signOut();
      return {
        ...res,
        hasPending: false,
        archivedCount,
        syncAttempted,
        syncSucceeded,
        syncSkippedOffline,
      };
    } finally {
      // Preserve the signing-out user's own unsynced archive (created above
      // by archiveAndClear, restored at their next sign-in); wipe every
      // other user's archive plus all local patient/clinical data so the
      // next user on a shared device finds nothing of the previous clinician.
      purgeLocalClinicalData(undefined, {
        keepArchiveForUserId: archiveUserId,
      });
    }
  },

  async resetPassword(email: string) {
    if (!supabase) throw new Error("Supabase is not configured");
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: resetPasswordRedirect(origin),
    });
  },

  getSession() {
    return supabase?.auth.getSession();
  },
};
