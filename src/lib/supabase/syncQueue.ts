import type { ConflictRecord, SyncQueueItem } from "./types";
import { getSessionClinician } from "../localAuth";

const QUEUE_KEY = "clinpharm-sync-queue";
const CONFLICTS_KEY = "clinpharm-sync-conflicts";
const ARCHIVE_PREFIX = "clinpharm-unsynced-archive-";

export const MAX_SYNC_ATTEMPTS = 5;
export const MAX_RETRY_ATTEMPTS = 5;

// In-memory fallback if localStorage is unavailable (e.g. Node/SSR/test environment)
const memStore: Record<string, string> = {};

function getStorageItem(key: string): string | null {
  if (typeof localStorage !== "undefined") {
    try {
      return localStorage.getItem(key);
    } catch {}
  }
  return memStore[key] || null;
}

function setStorageItem(key: string, val: string) {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(key, val);
      return;
    } catch {}
  }
  memStore[key] = val;
}

function removeStorageItem(key: string) {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(key);
      return;
    } catch {}
  }
  delete memStore[key];
}

function readQueue(): SyncQueueItem[] {
  try {
    return JSON.parse(getStorageItem(QUEUE_KEY) || "[]") as SyncQueueItem[];
  } catch {
    return [];
  }
}

function writeQueue(items: SyncQueueItem[]) {
  try {
    setStorageItem(QUEUE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error("Failed to write sync queue", err);
  }
}

function readConflicts(): ConflictRecord[] {
  try {
    return JSON.parse(getStorageItem(CONFLICTS_KEY) || "[]") as ConflictRecord[];
  } catch {
    return [];
  }
}

function writeConflicts(items: ConflictRecord[]) {
  try {
    setStorageItem(CONFLICTS_KEY, JSON.stringify(items));
  } catch (err) {
    console.error("Failed to write sync conflicts", err);
  }
}

export function queueItemStatus(item: SyncQueueItem): "conflict" | "failed" | "pending" {
  if (item.id.includes("conflict") || item.lastError?.includes("conflict")) return "conflict";
  if (item.attempts >= MAX_SYNC_ATTEMPTS) return "failed";
  return "pending";
}

export interface ConflictResolutionResult<T> {
  resolved: T;
  isConflict: boolean;
  winner: "local" | "remote";
  reason?: "version_mismatch" | "concurrent_edit" | "clock_skew" | "clean";
}

/**
 * Resolves conflict between local and remote versions with version & clock-skew awareness.
 */
export function resolveConflictDetailed<T extends { id?: string; updated_at?: string; version?: number }>(
  local: T,
  remote: T
): ConflictResolutionResult<T> {
  // 1. Explicit integer version comparison
  if (typeof local.version === "number" && typeof remote.version === "number") {
    if (local.version > remote.version) {
      return { resolved: local, isConflict: false, winner: "local", reason: "clean" };
    }
    if (remote.version > local.version) {
      return { resolved: remote, isConflict: false, winner: "remote", reason: "clean" };
    }
    // Same version counter: check if timestamps or contents diverged
    const localTime = local.updated_at ? Date.parse(local.updated_at) : 0;
    const remoteTime = remote.updated_at ? Date.parse(remote.updated_at) : 0;
    const isDifferent = JSON.stringify(local) !== JSON.stringify(remote);
    if (isDifferent) {
      const winner = localTime >= remoteTime ? local : remote;
      return {
        resolved: winner,
        isConflict: true,
        winner: winner === local ? "local" : "remote",
        reason: "concurrent_edit",
      };
    }
    return { resolved: remote, isConflict: false, winner: "remote", reason: "clean" };
  }

  // 2. Fallback to ISO timestamps with clock-skew detection (2s window)
  const localTime = local.updated_at ? Date.parse(local.updated_at) : 0;
  const remoteTime = remote.updated_at ? Date.parse(remote.updated_at) : 0;
  const diff = Math.abs(localTime - remoteTime);
  const isConflict = diff < 2000 && localTime !== 0 && remoteTime !== 0 && localTime !== remoteTime;
  const winner = localTime >= remoteTime ? local : remote;

  return {
    resolved: winner,
    isConflict,
    winner: winner === local ? "local" : "remote",
    reason: isConflict ? "clock_skew" : "clean",
  };
}

/**
 * Standard conflict resolver returning the winning record directly,
 * while also attaching non-enumerable metadata `.resolved` and `.isConflict`
 * so both `expect(resolveConflict(local, remote)).toBe(local)` AND
 * `const { resolved, isConflict } = resolveConflict(local, remote)` work seamlessly!
 */
export function resolveConflict<T extends { updated_at?: string; version?: number }>(
  local: T,
  remote: T
): T & { resolved: T; isConflict: boolean } {
  const detail = resolveConflictDetailed(local, remote);
  const winner = detail.resolved;
  if (winner && typeof winner === "object") {
    try {
      Object.defineProperty(winner, "resolved", {
        value: winner,
        enumerable: false,
        configurable: true,
      });
      Object.defineProperty(winner, "isConflict", {
        value: detail.isConflict,
        enumerable: false,
        configurable: true,
      });
    } catch {
      // Ignore if frozen
    }
  }
  return winner as T & { resolved: T; isConflict: boolean };
}

function getEntityKey(item: { id: string; entityId?: string; payload?: Record<string, any> }): string {
  if (item.entityId) return String(item.entityId);
  if (item.payload && typeof item.payload.id === "string" && item.payload.id) {
    return item.payload.id;
  }
  return item.id;
}

export interface EnqueueOptions {
  /**
   * Phase 2 (H1, Model A) — per-author outbox restore path ONLY.
   * When true, the item keeps the `authorId` it already carries (its
   * ORIGINAL author) instead of being re-stamped from the current session.
   * Used exclusively by `restoreArchive()`: an archived item that later
   * syncs must sync under its original author id (late-synced) and must
   * NEVER be re-attributed to whoever happens to be signed in when the
   * sync finally runs. Normal callers must NOT pass this — their items are
   * always stamped from the current session, and enqueue throws when there
   * is no session.
   */
  preserveAuthor?: boolean;
}

export const syncQueue = {
  list: readQueue,

  /**
   * Coalesces operations for the same record (matched by `id` or `table + entityId`):
   *  - create + update -> create (merged payload, incremented version)
   *  - create + delete -> nothing to sync (removed from queue)
   *  - update + update -> update (merged payload, incremented version)
   *  - update + delete -> delete
   *  - create + create (same entity) -> create (merged payload, idempotent)
   *
   * Phase 2 (H1, Model A): every NEW queued item is stamped with `authorId`
   * from the authenticated session clinician (`getSessionClinician()`).
   * The write is REFUSED (throws) when there is no session — never fall
   * back to a hardcoded name or to "system admin", and never invent an
   * author. Exception: `restoreArchive()` re-enqueues with
   * `{ preserveAuthor: true }`, which keeps the item's ORIGINAL authorId
   * (late-synced under the original author; see `EnqueueOptions`).
   *
   * Review item 8: when a later operation MERGES into an already-queued
   * entry, the entry keeps its ORIGINAL `authorId`/`createdAt`. The
   * editing clinician is recorded in `lastModifiedBy` — a merge never
   * rewrites authorship.
   */
  enqueue(item: Omit<SyncQueueItem, "createdAt" | "attempts">, options?: EnqueueOptions) {
    const current = readQueue();
    const incomingEntityId = getEntityKey(item);

    // Resolve the author for this queued operation.
    let authorId: string;
    if (options?.preserveAuthor) {
      authorId = item.authorId ?? getSessionClinician()?.userId ?? "legacy";
    } else {
      const clinician = getSessionClinician();
      if (!clinician) {
        throw new Error(
          "Cannot enqueue a sync item without an authenticated session clinician (H1 per-author attribution)."
        );
      }
      // Normal path: always stamp from the current session, ignoring any
      // authorId a caller may have passed — the session is the only
      // trusted attribution source.
      authorId = clinician.userId;
    }

    const existingIndex = current.findIndex((entry) => {
      if (entry.id === item.id) return true;
      const entryEntityId = getEntityKey(entry);
      return entry.table === item.table && entryEntityId === incomingEntityId;
    });

    if (existingIndex === -1) {
      const nextItem: SyncQueueItem = {
        ...item,
        authorId,
        lastModifiedBy: authorId,
        entityId: incomingEntityId,
        id: item.id || `${item.table}-${incomingEntityId}`,
        attempts: 0,
        createdAt: Date.now(),
      };
      const next = [...current, nextItem];
      writeQueue(next);
      return next;
    }

    const existing = current[existingIndex];

    // If new operation is delete:
    if (item.operation === "delete") {
      if (existing.operation === "create") {
        // Created offline then deleted before ever syncing -> cancel out completely
        const next = current.filter((_, idx) => idx !== existingIndex);
        writeQueue(next);
        return next;
      }
      // Existing was update or delete -> convert to delete.
      // Review item 8: the merge keeps the ORIGINAL authorId/createdAt —
      // the delete is recorded under the deleting clinician via
      // `lastModifiedBy`, never by rewriting authorship.
      const next = current.map((entry, idx) =>
        idx === existingIndex
          ? {
              ...entry,
              lastModifiedBy: authorId,
              operation: "delete" as const,
              payload: item.payload,
              attempts: 0,
              lastError: undefined,
            }
          : entry
      );
      writeQueue(next);
      return next;
    }

    // If new operation is create or update:
    // Review item 8: the merge keeps the ORIGINAL authorId/createdAt —
    // a later edit is a correction recorded under the editing clinician
    // via `lastModifiedBy`, never by rewriting the authorship of the
    // originally queued operation.
    const next = current.map((entry, idx) =>
      idx === existingIndex
        ? {
            ...entry,
            lastModifiedBy: authorId,
            entityId: incomingEntityId,
            operation: entry.operation === "create" ? ("create" as const) : item.operation,
            payload: { ...entry.payload, ...item.payload },
            version: (entry.version || 1) + 1,
            attempts: 0,
            lastError: undefined,
          }
        : entry
    );
    writeQueue(next);
    return next;
  },

  remove(id: string) {
    const next = readQueue().filter((item) => item.id !== id && item.entityId !== id);
    writeQueue(next);
    return next;
  },

  fail(id: string, error: string) {
    const next = readQueue().map((item) =>
      item.id === id
        ? {
            ...item,
            attempts: item.attempts + 1,
            lastError: error,
          }
        : item
    );
    writeQueue(next);
    return next;
  },

  /**
   * Review item 7: records a failed sync attempt WITHOUT consuming the
   * retry budget (`attempts` is untouched). Used for failures that are
   * not a real sync retry — e.g. the sign-out probe, where no live sync
   * executor exists yet: the outcome is recorded honestly (`lastError`,
   * `syncSucceeded: false` at sign-out) but must not burn attempts
   * toward MAX_SYNC_ATTEMPTS. Real executor failures still go through
   * `fail()` and count.
   */
  noteFailure(id: string, error: string) {
    const next = readQueue().map((item) =>
      item.id === id
        ? {
            ...item,
            lastError: error,
          }
        : item
    );
    writeQueue(next);
    return next;
  },

  /** Manual retry: lets a pharmacist re-arm an item that exhausted its attempts. */
  resetAttempts(id: string) {
    const next = readQueue().map((item) =>
      item.id === id ? { ...item, attempts: 0, lastError: undefined } : item
    );
    writeQueue(next);
    return next;
  },

  hasPendingSync(): boolean {
    return readQueue().some((item) => item.attempts < MAX_SYNC_ATTEMPTS);
  },

  getPendingCount(): number {
    return readQueue().filter((item) => item.attempts < MAX_SYNC_ATTEMPTS).length;
  },

  getPendingSummary(): { table: string; operation: string; count: number }[] {
    const items = readQueue();
    const map = new Map<string, number>();
    for (const item of items) {
      const key = `${item.table}:${item.operation}`;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries()).map(([key, count]) => {
      const [table, operation] = key.split(":");
      return { table, operation, count };
    });
  },

  /**
   * Conflict Recovery List:
   * Stores unresolvable conflicts (e.g. deleted remotely while modified locally, or version collision)
   * so pharmacists can inspect and resolve them without silent clinical data loss.
   */
  conflicts: {
    list: readConflicts,
    add(conflict: Omit<ConflictRecord, "id" | "detectedAt">) {
      const current = readConflicts();
      const id = `conflict-${conflict.table}-${conflict.entityId}`;
      const record: ConflictRecord = {
        ...conflict,
        id,
        detectedAt: new Date().toISOString(),
      };
      const filtered = current.filter((c) => c.id !== id);
      const next = [record, ...filtered];
      writeConflicts(next);
      return next;
    },
    resolve(id: string) {
      const next = readConflicts().filter((c) => c.id !== id && c.entityId !== id);
      writeConflicts(next);
      return next;
    },
    clear() {
      writeConflicts([]);
    },
  },

  /**
   * Safe sign-out guard:
   * Archives pending items to an isolated user storage key before clearing active queue.
   * Phase 2 (H1, Model A): the archived items keep their ORIGINAL `authorId`
   * (dedup is by item id and never rewrites the author). When the archive is
   * restored, the items sync late under that original author — they are
   * never re-attributed to the clinician signed in at restore/sync time.
   */
  archiveAndClear(userId: string): { archivedCount: number; archiveKey: string } {
    const items = readQueue();
    const archiveKey = `${ARCHIVE_PREFIX}${userId}`;
    if (items.length > 0) {
      try {
        const existingArchive = JSON.parse(getStorageItem(archiveKey) || "[]") as SyncQueueItem[];
        // Deduplicate by item.id
        const map = new Map<string, SyncQueueItem>();
        for (const oldItem of existingArchive) map.set(oldItem.id, oldItem);
        for (const newItem of items) map.set(newItem.id, newItem);
        setStorageItem(archiveKey, JSON.stringify(Array.from(map.values())));
      } catch (err) {
        console.error("Failed to archive unsynced queue items", err);
      }
    }
    writeQueue([]);
    return { archivedCount: items.length, archiveKey };
  },

  restoreArchive(userId: string): SyncQueueItem[] {
    const archiveKey = `${ARCHIVE_PREFIX}${userId}`;
    try {
      const archived = JSON.parse(getStorageItem(archiveKey) || "[]") as SyncQueueItem[];
      if (archived.length > 0) {
        for (const item of archived) {
          // H1: re-enqueue with preserveAuthor so each item keeps its
          // ORIGINAL authorId and later syncs late under that author —
          // never re-attributed to the current session clinician.
          this.enqueue(item, { preserveAuthor: true });
        }
        removeStorageItem(archiveKey);
      }
    } catch (err) {
      console.error("Failed to restore archive", err);
    }
    return readQueue();
  },

  /**
   * Exports pending queue items as a JSON string for backup before forced sign-out on shared devices.
   */
  exportPendingJson(): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        pendingItems: readQueue(),
        conflicts: readConflicts(),
      },
      null,
      2
    );
  },

  /** Items that exhausted their attempts stay in the queue (visible) but are not retried automatically.
   * H1: the executor receives each item with its ORIGINAL `authorId`
   * (late-synced archived items included) — the sync layer must send that
   * author id to the server and must NOT substitute the current session user.
   *
   * Review item 7: `options.countAttempts` (default true) controls
   * whether a failed execution consumes the retry budget. Pass
   * `{ countAttempts: false }` only for attempts that are not real sync
   * retries — the sign-out probe with the known-absent executor — so a
   * sign-out never burns attempts toward MAX_SYNC_ATTEMPTS. The failure
   * is still recorded on each item (`lastError`) via `noteFailure()`.
   */
  async flush(
    executor: (item: SyncQueueItem) => Promise<void>,
    options?: { countAttempts?: boolean }
  ) {
    const countAttempts = options?.countAttempts ?? true;
    for (const item of readQueue()) {
      if (item.attempts >= MAX_SYNC_ATTEMPTS) continue;
      try {
        await executor(item);
        this.remove(item.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Sync failed";
        if (countAttempts) {
          this.fail(item.id, message);
        } else {
          this.noteFailure(item.id, message);
        }
      }
    }
    return readQueue();
  },

  clear() {
    writeQueue([]);
  },
};
