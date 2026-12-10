export type SyncState = "synced" | "pending" | "failed" | "conflict";

export interface SyncQueueItem {
  id: string; // Deterministic operation ID (e.g. `case-${entityId}` or `${entityId}`)
  entityId?: string; // Stable Entity UUID
  operation: "create" | "update" | "delete";
  table: "clinical_patients" | "clinical_cases" | "clinical_interventions" | "medication_reviews";
  payload: Record<string, any>;
  createdAt: number;
  attempts: number;
  lastError?: string;
  version?: number;
  /**
   * Phase 2 (H1, Model A) — per-author outbox. The id of the authenticated
   * session clinician who made the pending change, stamped at enqueue time
   * by `syncQueue.enqueue()` from `getSessionClinician()`. Optional in the
   * stored type only because queue items created before H1 carry no author
   * (they read as 'legacy'); `enqueue()` always stamps it for new items and
   * refuses (throws) when there is no session. An archived item keeps its
   * ORIGINAL authorId on restore — it syncs late under its original author
   * and is never re-attributed to the clinician who happens to be signed in
   * when the sync finally runs.
   */
  authorId?: string;
  /**
   * Phase 2 (H1 review item 8) — the clinician who made the LATEST edit
   * merged into this pending operation. Authorship (`authorId`) always
   * stays with the clinician who created the queued operation; a later
   * edit by another clinician is recorded here, never by rewriting
   * `authorId`. On a fresh enqueue this equals `authorId`.
   */
  lastModifiedBy?: string;
}

export interface ConflictRecord<T = Record<string, any>> {
  id: string;
  entityId: string;
  table: SyncQueueItem["table"];
  local: T;
  remote: T | null;
  reason: "concurrent_edit" | "deleted_remotely" | "stale_update";
  detectedAt: string;
}

export interface CloudPatient {
  id: string;
  owner_id: string;
  initials: string;
  name: string;
  ward: string;
  issue: string;
  status: string;
  color: string;
  sync_state?: SyncState;
  version?: number;
  created_at: string;
  updated_at: string;
}

export type PatientDraft = Omit<CloudPatient, "owner_id" | "created_at" | "updated_at"> & {
  sync_state?: SyncState;
};

export interface ClinicalCaseRecord {
  id?: string;
  owner_id?: string;
  /** Phase 2 (H1): author of the record — the session clinician, NOT the sync owner (`owner_id`). */
  author_id?: string;
  author_name?: string;
  patient_id?: string | null;
  title: string;
  current_step?: number;
  source_verified?: boolean;
  /**
   * Evidence gate inputs (H6 / D5 tightened) — same fields as
   * InterventionRecord, so createCase enforces the same gate.
   */
  evidence_url?: string;
  evidence_level?: string;
  severity?: 'high' | 'medium' | 'low';
  insufficient_evidence_acknowledged?: boolean;
  data?: Record<string, unknown>;
  version?: number;
  created_at?: string;
  updated_at?: string;
}

export interface InterventionRecord {
  id?: string;
  owner_id?: string;
  /** Phase 2 (H1): author of the record — the session clinician, NOT the sync owner (`owner_id`). */
  author_id?: string;
  author_name?: string;
  patient_id?: string | null;
  intervention_type: string;
  soap_note?: string;
  evidence_url?: string;
  evidence_level?: string;
  /**
   * Evidence gate inputs (H6 / D5 tightened): `source_verified` is the
   * pharmacist's confirmation they verified the original source behind
   * `evidence_url` — the gate requires it for high-severity
   * recommendations. `insufficient_evidence_acknowledged` is the explicit
   * acknowledgement that finalizes only NON-high-severity work. Pre-gate
   * rows carry no value (treated as unverified / unacknowledged).
   */
  source_verified?: boolean;
  severity?: 'high' | 'medium' | 'low';
  insufficient_evidence_acknowledged?: boolean;
  status?: "draft" | "submitted" | "accepted" | "rejected";
  version?: number;
  created_at?: string;
  updated_at?: string;
}

export interface MedicationReviewRecord {
  id?: string;
  owner_id?: string;
  /** Phase 2 (H1): author of the record — the session clinician, NOT the sync owner (`owner_id`). */
  author_id?: string;
  author_name?: string;
  patient_id?: string | null;
  indication: string;
  effectiveness?: string;
  safety?: string;
  status?: "draft" | "submitted" | "completed";
  version?: number;
  created_at?: string;
  updated_at?: string;
}

export interface GuidelineRecord {
  id: string;
  organization: string;
  title: string;
  year?: number;
  tier: string;
  source_url: string;
  status: string;
}
