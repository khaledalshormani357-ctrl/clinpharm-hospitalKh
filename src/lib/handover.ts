/**
 * Phase 2 (H1, Model A) — I-PASS shift handover.
 *
 * Model A: the SERVER holds the patient record; the local handover store
 * here is the offline-first artefact that the outgoing clinician writes and
 * the incoming clinician reads and acknowledges. The outgoing clinician's
 * entries are READ-ONLY to the incoming clinician: there is deliberately NO
 * edit/update function in this module. A change is a NEW handover item
 * (corrections never overwrite — see `src/types/clinical.ts`), so the
 * handover history always shows who handed over what, when.
 *
 * Per-author attribution: every handover is stamped with the authenticated
 * session clinician (`getSessionClinician()`); creation is REFUSED (throws)
 * when there is no session. Acknowledgement is recorded under the
 * acknowledging clinician and is itself an audited action (`HANDOVER`).
 *
 * Server note: the matching server table + RLS live in
 * `supabase/migrations/0005_h1_model_a.sql`. Until the live backend enforces
 * author-scoped writes and the acknowledgement-only update rule (owner
 * decision D3), the local store is the only enforcement — do not treat this
 * model as tamper-proof.
 */
import { getSessionClinician } from "./localAuth";
import {
  appendSystemAuditLog,
  type SystemAuditLogEntry,
} from "./usersManager";

export const HANDOVER_STORAGE_KEY = "clinpharm-handovers-v1";

export type HandoverSeverity = "stable" | "watcher" | "unstable";
export type HandoverStatus = "open" | "acknowledged";

/**
 * I-PASS handover item.
 *  I — Illness severity (`severity`)
 *  P — Patient summary (`summary`)
 *  A — Action list (`actionList`: open tasks for the receiver)
 *  S — Situation awareness & contingency (`contingency`: if-then)
 *  S — Synthesis by receiver (`acknowledgedBy*` + `acknowledgedAt`: the
 *      receiver's explicit confirmation of receipt)
 * `toUserId` null means the handover is addressed to any on-duty clinician
 * of the next shift, not to one named receiver.
 */
export interface HandoverItem {
  id: string;
  patientId: string;
  patientName: string;
  severity: HandoverSeverity;
  summary: string;
  actionList: string[];
  contingency: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string | null;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedByUserId?: string;
  acknowledgedByName?: string;
  status: HandoverStatus;
}

export type NewHandoverInput = Omit<
  HandoverItem,
  "id" | "fromUserId" | "fromUserName" | "createdAt" | "status" | "acknowledgedAt" | "acknowledgedByUserId" | "acknowledgedByName"
> & { id?: string };

// ---------------------------------------------------------------------------
// Audit helpers (H1). `appendSystemAuditLog` takes the actor from the session
// inside `usersManager`; the caller only supplies the category + bilingual
// action strings. The `as unknown as` cast is deliberate: the
// `CLINICAL_ACTION` / `HANDOVER` categories are being added to
// `SystemAuditLogEntry['category']` by the parallel Agent A work on
// `usersManager.ts`; the cast keeps this module compiling until that lands
// and stays valid afterwards (a cast to a wider union member is a no-op).
// ---------------------------------------------------------------------------
type AuditCategory = SystemAuditLogEntry["category"];
const CLINICAL_ACTION_CATEGORY = "CLINICAL_ACTION" as unknown as AuditCategory;
const HANDOVER_CATEGORY = "HANDOVER" as unknown as AuditCategory;

export function auditClinicalAction(actionAr: string, actionEn: string): void {
  appendSystemAuditLog(actionAr, actionEn, CLINICAL_ACTION_CATEGORY);
}

export function auditHandoverAction(actionAr: string, actionEn: string): void {
  appendSystemAuditLog(actionAr, actionEn, HANDOVER_CATEGORY);
}

// ---------------------------------------------------------------------------
// Storage (localStorage with an in-memory fallback for Node/test runtimes)
// ---------------------------------------------------------------------------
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

function readHandovers(): HandoverItem[] {
  try {
    const parsed = JSON.parse(getStorageItem(HANDOVER_STORAGE_KEY) || "[]") as HandoverItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHandovers(items: HandoverItem[]) {
  try {
    setStorageItem(HANDOVER_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error("Failed to write handovers", err);
  }
}

/**
 * Creates a handover item stamped with the session clinician as author.
 *
 * @throws when there is no authenticated session (the write MUST be
 * refused — never fall back to a hardcoded name or to "system admin", and
 * never invent an author name), or when `patientId` / `summary` are empty.
 */
export function createHandover(input: NewHandoverInput): HandoverItem {
  const clinician = getSessionClinician();
  if (!clinician) {
    throw new Error(
      "Cannot create a handover without an authenticated session clinician (H1 per-author attribution)."
    );
  }
  if (!input.patientId || !input.summary.trim()) {
    throw new Error("A handover requires a patient and a non-empty summary (I-PASS).");
  }
  const item: HandoverItem = {
    ...input,
    id: input.id || `ho-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    summary: input.summary.trim(),
    actionList: input.actionList.map((a) => a.trim()).filter(Boolean),
    contingency: input.contingency.trim(),
    fromUserId: clinician.userId,
    fromUserName: clinician.nameAr || clinician.nameEn,
    createdAt: new Date().toISOString(),
    status: "open",
  };
  writeHandovers([item, ...readHandovers()]);
  auditHandoverAction(
    `تسليم مناوبة لمريض ${item.patientName} (خطورة: ${item.severity}) إلى ${item.toUserId ? "طبيب/صيدلي محدد" : "أي مناوب قادم"}.`,
    `Handed over patient ${item.patientName} (severity: ${item.severity}) to ${item.toUserId ? "a named clinician" : "any on-duty clinician"}.`
  );
  return item;
}

/**
 * Records the incoming clinician's explicit receipt of a handover
 * ("تأكيد الاستلام"). The acknowledgement is stamped with the acknowledging
 * clinician + timestamp, and is itself an audited action.
 *
 * Idempotent: acknowledging an already-acknowledged item returns it
 * unchanged without writing a second audit entry.
 *
 * @throws when there is no authenticated session, or when the id is unknown.
 */
export function acknowledgeHandover(id: string): HandoverItem {
  const clinician = getSessionClinician();
  if (!clinician) {
    throw new Error(
      "Cannot acknowledge a handover without an authenticated session clinician (H1 per-author attribution)."
    );
  }
  const items = readHandovers();
  const idx = items.findIndex((h) => h.id === id);
  if (idx === -1) {
    throw new Error(`Handover not found: ${id}`);
  }
  const existing = items[idx];
  if (existing.status === "acknowledged") {
    return existing;
  }
  const updated: HandoverItem = {
    ...existing,
    status: "acknowledged",
    acknowledgedAt: new Date().toISOString(),
    acknowledgedByUserId: clinician.userId,
    acknowledgedByName: clinician.nameAr || clinician.nameEn,
  };
  const next = items.map((h, i) => (i === idx ? updated : h));
  writeHandovers(next);
  auditHandoverAction(
    `تأكيد استلام تسليم المناوبة لمريض ${updated.patientName} (من ${updated.fromUserName}).`,
    `Acknowledged receipt of the handover for patient ${updated.patientName} (from ${updated.fromUserName}).`
  );
  return updated;
}

/** Open (unacknowledged) handovers, newest first. */
export function listOpenHandovers(): HandoverItem[] {
  return readHandovers().filter((h) => h.status === "open");
}

/** All handovers for one patient, newest first (open + acknowledged). */
export function listHandoversForPatient(patientId: string): HandoverItem[] {
  return readHandovers().filter((h) => h.patientId === patientId);
}

/** All handovers, newest first. Read-only snapshots — mutating a returned
 * object never touches the store (entries are re-read from storage). */
export function listAllHandovers(): HandoverItem[] {
  return readHandovers();
}

// NOTE (deliberate omission): there is NO update/edit function for handover
// items. The outgoing clinician's entries are read-only to the incoming
// clinician; a change is a NEW handover item via `createHandover()`.
// Acknowledgement (`acknowledgeHandover`) is the only permitted mutation,
// and it only ever appends the receiver's confirmation.
