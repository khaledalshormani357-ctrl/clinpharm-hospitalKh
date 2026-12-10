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
  getActiveHospitalUser,
  type SystemAuditLogEntry,
} from "./usersManager";
import type { Ward } from "../types/clinical";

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
  /**
   * Review item 4: nullable. A handover survives the deletion of its
   * patient (the server FK is `on delete set null`) — the artefact is
   * append-only history. New handovers ALWAYS require a patient
   * (`createHandover` throws on an empty/null id); `null` only arises
   * for a handover whose patient was deleted afterwards. Readers must
   * tolerate it (they do: a null id simply matches no patient query).
   */
  patientId: string | null;
  patientName: string;
  /**
   * Review item 6: the patient's ward at handover time — the ward scope
   * for reads. `null` = legacy handover created before ward scoping;
   * legacy items stay readable to any signed-in clinician (see
   * `isHandoverVisibleTo`). New handovers always carry a ward.
   */
  ward: Ward | null;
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
  "id" | "fromUserId" | "fromUserName" | "createdAt" | "status" | "acknowledgedAt" | "acknowledgedByUserId" | "acknowledgedByName" | "ward"
> & { id?: string; ward?: Ward | null };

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
 * Ward (review item 6): the caller's `ward` (the patient's ward) wins;
 * otherwise the author's ward is used when the author covers exactly
 * one ward; otherwise the handover carries `ward: null` (legacy-visible).
 * The panel always passes the patient's ward.
 *
 * @throws when there is no authenticated session (the write MUST be
 * refused — never fall back to a hardcoded name or to "system admin", and
 * never invent an author name), when `patientId` / `summary` are empty,
 * or when the author names THEMSELVES as the receiver (review item 5:
 * the author must never be able to acknowledge their own handover, so
 * they cannot be their own designated receiver either).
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
  if (input.toUserId !== null && input.toUserId === clinician.userId) {
    throw new Error(
      "The author cannot name themselves as the receiver of their own handover (review item 5: the author must never acknowledge their own handover)."
    );
  }
  const authorWards = getActiveHospitalUser()?.wards ?? [];
  const ward =
    input.ward ?? (authorWards.length === 1 ? authorWards[0] : null);
  const item: HandoverItem = {
    ...input,
    ward,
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
  // Audit by patient ID only (audit-names follow-up): the audit log
  // survives sign-out in localStorage, so a patient NAME in this text
  // would be readable by the next user on a shared device.
  auditHandoverAction(
    `تسليم مناوبة للمريض (ID: ${item.patientId}) (خطورة: ${item.severity}) إلى ${item.toUserId ? "طبيب/صيدلي محدد" : "أي مناوب قادم"}.`,
    `Handed over patient (ID: ${item.patientId}) (severity: ${item.severity}) to ${item.toUserId ? "a named clinician" : "any on-duty clinician"}.`
  );
  return item;
}

/**
 * Records the incoming clinician's explicit receipt of a handover
 * ("تأكيد الاستلام"). The acknowledgement is stamped with the acknowledging
 * clinician + timestamp, and is itself an audited action.
 *
 * Acknowledgement policy (review item 5): only the designated receiver
 * may acknowledge. The AUTHOR can never acknowledge their own handover,
 * and no other clinician may acknowledge a handover addressed to a named
 * receiver. A handover addressed to "any on-duty clinician"
 * (`toUserId: null`) may be acknowledged by any authenticated clinician
 * EXCEPT its author.
 *
 * Idempotent: acknowledging an already-acknowledged item returns it
 * unchanged without writing a second audit entry. The idempotency check
 * runs BEFORE the policy checks, so re-acknowledging an already-received
 * handover never throws.
 *
 * @throws when there is no authenticated session, when the id is unknown,
 * when the author tries to acknowledge their own handover, or when a
 * clinician who is not the designated receiver tries to acknowledge.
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
  if (clinician.userId === existing.fromUserId) {
    throw new Error(
      "The author cannot acknowledge their own handover (review item 5)."
    );
  }
  if (existing.toUserId !== null && clinician.userId !== existing.toUserId) {
    throw new Error(
      "Only the designated receiver may acknowledge this handover (review item 5)."
    );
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
  // Audit by patient ID only (audit-names follow-up): the audit log
  // survives sign-out in localStorage, so a patient NAME in this text
  // would be readable by the next user on a shared device.
  auditHandoverAction(
    `تأكيد استلام تسليم المناوبة للمريض (ID: ${updated.patientId}) (من ${updated.fromUserName}).`,
    `Acknowledged receipt of the handover for patient (ID: ${updated.patientId}) (from ${updated.fromUserName}).`
  );
  return updated;
}

// ---------------------------------------------------------------------------
// Ward-scoped reads (review item 6).
//
// Rule — a handover is visible to the session clinician when ANY of these
// holds:
//   1. it carries no ward (legacy, created before ward scoping — it stays
//      readable to any signed-in clinician so pre-existing shift
//      information is never hidden by the upgrade), or
//   2. the clinician authored it, or
//   3. the clinician is its designated receiver, or
//   4. the handover's ward is one of the clinician's `wards`.
// A clinician whose user record carries no `wards` (stored before the
// field existed) has no ward coverage — fail-closed — but still sees
// their own authored and designated-receiver handovers. With no session
// nothing is visible. The server-side mirror of this rule (RLS) is still
// a D3 follow-up; the local store is the enforcement here.
// ---------------------------------------------------------------------------
export interface HandoverViewer {
  userId: string;
  wards: Ward[];
}

export function isHandoverVisibleTo(
  handover: HandoverItem,
  viewer: HandoverViewer | null
): boolean {
  if (!viewer) return false;
  if (handover.ward == null) return true;
  if (handover.fromUserId === viewer.userId) return true;
  if (handover.toUserId !== null && handover.toUserId === viewer.userId) {
    return true;
  }
  return viewer.wards.includes(handover.ward);
}

function getSessionViewer(): HandoverViewer | null {
  const clinician = getSessionClinician();
  if (!clinician) return null;
  return {
    userId: clinician.userId,
    wards: getActiveHospitalUser()?.wards ?? [],
  };
}

/** Open (unacknowledged) handovers visible to the session clinician, newest first. */
export function listOpenHandovers(): HandoverItem[] {
  const viewer = getSessionViewer();
  return readHandovers().filter(
    (h) => h.status === "open" && isHandoverVisibleTo(h, viewer)
  );
}

/** All handovers for one patient visible to the session clinician, newest first (open + acknowledged). */
export function listHandoversForPatient(patientId: string): HandoverItem[] {
  const viewer = getSessionViewer();
  return readHandovers().filter(
    (h) => h.patientId === patientId && isHandoverVisibleTo(h, viewer)
  );
}

/** All handovers visible to the session clinician, newest first. Read-only snapshots — mutating a returned
 * object never touches the store (entries are re-read from storage). */
export function listAllHandovers(): HandoverItem[] {
  const viewer = getSessionViewer();
  return readHandovers().filter((h) => isHandoverVisibleTo(h, viewer));
}

// NOTE (deliberate omission): there is NO update/edit function for handover
// items. The outgoing clinician's entries are read-only to the incoming
// clinician; a change is a NEW handover item via `createHandover()`.
// Acknowledgement (`acknowledgeHandover`) is the only permitted mutation,
// and it only ever appends the receiver's confirmation.
