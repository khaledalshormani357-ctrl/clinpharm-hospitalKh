import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./localAuth", () => ({
  getSessionClinician: vi.fn(),
  isAuthenticated: vi.fn(() => false),
}));

import { getSessionClinician } from "./localAuth";
import {
  buildClinicalIntervention,
  normalizeAuthor,
  LEGACY_AUTHOR_ID,
  type ClinicalIntervention,
} from "../types/clinical";
import { syncQueue } from "./supabase/syncQueue";
import * as handoverModule from "./handover";
import {
  acknowledgeHandover,
  createHandover,
  listAllHandovers,
  listHandoversForPatient,
  listOpenHandovers,
  HANDOVER_STORAGE_KEY,
} from "./handover";

const mockSession = vi.mocked(getSessionClinician);

const CLINICIAN_A = {
  userId: "user-a",
  nameAr: "د. أحمد الأول",
  nameEn: "Dr. Ahmed A",
  role: "clinical_pharmacist",
};
const CLINICIAN_B = {
  userId: "user-b",
  nameAr: "د. سارة الثاني",
  nameEn: "Dr. Sara B",
  role: "attending_physician",
};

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
}

beforeEach(() => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage =
    new MemoryStorage();
  mockSession.mockReset();
  mockSession.mockReturnValue(CLINICIAN_A);
});

const baseInterventionInput = {
  patientId: "pt-1",
  patientName: "Test Patient",
  mrn: "MRN-1",
  ward: "ICU" as const,
  date: "2026-12-09",
  drpType: "renal_dose_adjustment" as const,
  medicationInvolved: "Vancomycin",
  clinicalIssue: "High trough",
  proposedRecommendation: "Hold next dose",
  rationale: "Supratherapeutic exposure",
  severity: "high" as const,
  physician: "Dr. Attending",
  status: "pending" as const,
};

describe("H1 (a) — attribution stamped on intervention creators", () => {
  it("stamps authorId/authorName/createdAt from the mocked session (shared factory used by all three creation sites)", () => {
    // DocumentationPanel, GuidelinesPanel and PatientDetailsModal all build
    // new interventions through buildClinicalIntervention, so proving the
    // factory proves all three creators.
    const created = buildClinicalIntervention(baseInterventionInput, CLINICIAN_A);
    expect(created.authorId).toBe("user-a");
    expect(created.authorName).toBe("د. أحمد الأول");
    expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    // `pharmacist` is a derived display field only, not the attribution source.
    expect(created.pharmacist).toBe("د. أحمد الأول");
    expect(created.authorId).not.toBe("legacy");
  });

  it("refuses the write with no session — never falls back to a hardcoded name", () => {
    expect(() => buildClinicalIntervention(baseInterventionInput, null)).toThrow(
      /without an authenticated session/
    );
  });

  it("syncQueue.enqueue stamps authorId from the session and refuses with no session", () => {
    const queued = syncQueue.enqueue({
      id: "case-pt-1",
      entityId: "pt-1",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "pt-1" },
    });
    expect(queued).toHaveLength(1);
    expect(queued[0].authorId).toBe("user-a");

    mockSession.mockReturnValue(null);
    expect(() =>
      syncQueue.enqueue({
        id: "case-pt-2",
        entityId: "pt-2",
        operation: "create",
        table: "clinical_cases",
        payload: { id: "pt-2" },
      })
    ).toThrow(/without an authenticated session/);
  });
});

describe("H1 (b) — per-author outbox: archived items keep their original author", () => {
  it("archiveAndClear keeps authorId on archived items and restoreArchive syncs them late under the ORIGINAL author", () => {
    mockSession.mockReturnValue(CLINICIAN_A);
    syncQueue.enqueue({
      id: "int-1",
      entityId: "int-1",
      operation: "create",
      table: "clinical_interventions",
      payload: { id: "int-1" },
    });

    const { archivedCount, archiveKey } = syncQueue.archiveAndClear("user-a");
    expect(archivedCount).toBe(1);
    expect(archiveKey).toBe("clinpharm-unsynced-archive-user-a");
    const archived = JSON.parse(
      localStorage.getItem(archiveKey) || "[]"
    ) as { authorId?: string }[];
    expect(archived[0].authorId).toBe("user-a");
    expect(syncQueue.list()).toHaveLength(0);

    // A different clinician is now signed in — the restored item must NOT
    // be re-attributed to them.
    mockSession.mockReturnValue(CLINICIAN_B);
    const restored = syncQueue.restoreArchive("user-a");
    expect(restored).toHaveLength(1);
    expect(restored[0].authorId).toBe("user-a");
    expect(localStorage.getItem(archiveKey)).toBeNull();
  });

  it("a coalesced update by a later clinician re-stamps the pending op to the latest writer", () => {
    mockSession.mockReturnValue(CLINICIAN_A);
    syncQueue.enqueue({
      id: "case-pt-9",
      entityId: "pt-9",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "pt-9", title: "v1" },
    });
    mockSession.mockReturnValue(CLINICIAN_B);
    const merged = syncQueue.enqueue({
      id: "case-pt-9",
      entityId: "pt-9",
      operation: "update",
      table: "clinical_cases",
      payload: { title: "v2" },
    });
    expect(merged).toHaveLength(1);
    expect(merged[0].authorId).toBe("user-b");
  });
});

describe("H1 (c) — handover create → acknowledge flow", () => {
  const handoverInput = {
    patientId: "pt-1",
    patientName: "Test Patient",
    severity: "watcher" as const,
    summary: "Stable overnight, watch SCr.",
    actionList: ["Recheck SCr in the morning", "Review culture result"],
    contingency: "If SCr rises above 2.0 then hold the next dose and call the team.",
    toUserId: null,
  };

  it("creates a handover stamped with the session clinician and lists it as open", () => {
    const created = createHandover(handoverInput);
    expect(created.fromUserId).toBe("user-a");
    expect(created.fromUserName).toBe("د. أحمد الأول");
    expect(created.status).toBe("open");
    expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(created.actionList).toEqual([
      "Recheck SCr in the morning",
      "Review culture result",
    ]);
    expect(listOpenHandovers()).toHaveLength(1);
    expect(listHandoversForPatient("pt-1")).toHaveLength(1);
    expect(listHandoversForPatient("pt-2")).toHaveLength(0);
    expect(localStorage.getItem(HANDOVER_STORAGE_KEY)).toContain("user-a");
  });

  it("acknowledgement is recorded under the ACKNOWLEDGING clinician, not the author", () => {
    const created = createHandover(handoverInput);
    // The incoming shift signs in as a different clinician and acknowledges.
    mockSession.mockReturnValue(CLINICIAN_B);
    const acked = acknowledgeHandover(created.id);
    expect(acked.status).toBe("acknowledged");
    expect(acked.acknowledgedByUserId).toBe("user-b");
    expect(acked.acknowledgedByName).toBe("د. سارة الثاني");
    expect(acked.acknowledgedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    // The author is untouched.
    expect(acked.fromUserId).toBe("user-a");
    expect(listOpenHandovers()).toHaveLength(0);
    expect(listHandoversForPatient("pt-1")).toHaveLength(1);
  });

  it("acknowledging twice is idempotent and does not re-stamp the receiver", () => {
    const created = createHandover(handoverInput);
    mockSession.mockReturnValue(CLINICIAN_B);
    const first = acknowledgeHandover(created.id);
    mockSession.mockReturnValue(CLINICIAN_A);
    const second = acknowledgeHandover(created.id);
    expect(second.acknowledgedByUserId).toBe("user-b");
    expect(second.acknowledgedAt).toBe(first.acknowledgedAt);
    expect(listAllHandovers()).toHaveLength(1);
  });

  it("refuses create and acknowledge with no session", () => {
    mockSession.mockReturnValue(null);
    expect(() => createHandover(handoverInput)).toThrow(
      /without an authenticated session/
    );
    mockSession.mockReturnValue(CLINICIAN_A);
    const created = createHandover(handoverInput);
    mockSession.mockReturnValue(null);
    expect(() => acknowledgeHandover(created.id)).toThrow(
      /without an authenticated session/
    );
  });

  it("acknowledging an unknown id throws", () => {
    expect(() => acknowledgeHandover("ho-does-not-exist")).toThrow(/not found/);
  });
});

describe("H1 (d) — legacy records without author fields read as 'legacy'", () => {
  it("normalizeAuthor resolves a pre-H1 patient to authorId 'legacy' without crashing", () => {
    const legacyPatient = {
      id: "pt-legacy",
      admissionDate: "2026-01-05",
    } as unknown as Parameters<typeof normalizeAuthor>[0];
    const norm = normalizeAuthor(legacyPatient, "2026-01-05");
    expect(norm.authorId).toBe(LEGACY_AUTHOR_ID);
    expect(norm.authorName).toBe("legacy");
    expect(norm.createdAt).toBe("2026-01-05");
  });

  it("normalizeAuthor keeps a legacy intervention's pharmacist display name but never invents an author id", () => {
    const legacyIntervention = {
      pharmacist: "Dr. Old Name",
      date: "2026-01-05",
    } as unknown as ClinicalIntervention;
    const norm = normalizeAuthor(legacyIntervention, legacyIntervention.date);
    expect(norm.authorId).toBe("legacy");
    expect(norm.authorName).toBe("Dr. Old Name");
    expect(norm.createdAt).toBe("2026-01-05");
  });

  it("normalizeAuthor handles a record with no author fields at all", () => {
    const norm = normalizeAuthor({} as Parameters<typeof normalizeAuthor>[0]);
    expect(norm.authorId).toBe("legacy");
    expect(norm.authorName).toBe("legacy");
    expect(norm.createdAt).toBe("");
  });

  it("normalizeAuthor passes through real attribution untouched", () => {
    const norm = normalizeAuthor({
      authorId: "user-a",
      authorName: "د. أحمد الأول",
      createdAt: "2026-12-09T08:00:00.000Z",
    });
    expect(norm).toEqual({
      authorId: "user-a",
      authorName: "د. أحمد الأول",
      createdAt: "2026-12-09T08:00:00.000Z",
      updatedAt: undefined,
    });
  });
});

describe("H1 (e) — no edit path mutates an existing handover", () => {
  it("the module exports no update/edit function", () => {
    expect("updateHandover" in handoverModule).toBe(false);
    expect("editHandover" in handoverModule).toBe(false);
    expect("updateHandoverItem" in handoverModule).toBe(false);
    expect("saveHandover" in handoverModule).toBe(false);
  });

  it("acknowledgement never changes the handed-over content", () => {
    const created = createHandover({
      patientId: "pt-1",
      patientName: "Test Patient",
      severity: "unstable",
      summary: "Original summary",
      actionList: ["Original task"],
      contingency: "If X then Y.",
      toUserId: null,
    });
    mockSession.mockReturnValue(CLINICIAN_B);
    const acked = acknowledgeHandover(created.id);
    expect(acked.summary).toBe("Original summary");
    expect(acked.actionList).toEqual(["Original task"]);
    expect(acked.contingency).toBe("If X then Y.");
    expect(acked.severity).toBe("unstable");
    expect(acked.fromUserId).toBe("user-a");
    expect(acked.createdAt).toBe(created.createdAt);
  });

  it("mutating a returned object never corrupts the store", () => {
    const created = createHandover({
      patientId: "pt-1",
      patientName: "Test Patient",
      severity: "stable",
      summary: "Do not mutate me",
      actionList: ["Task"],
      contingency: "",
      toUserId: null,
    });
    const listed = listAllHandovers();
    listed[0].summary = "MUTATED";
    listed[0].actionList.push("INJECTED");
    const reRead = listAllHandovers();
    expect(reRead[0].summary).toBe("Do not mutate me");
    expect(reRead[0].actionList).toEqual(["Task"]);
    expect(reRead[0].id).toBe(created.id);
  });

  it("a correction is a NEW handover item, never an overwrite of the original", () => {
    const first = createHandover({
      patientId: "pt-1",
      patientName: "Test Patient",
      severity: "watcher",
      summary: "First version",
      actionList: [],
      contingency: "",
      toUserId: null,
    });
    const second = createHandover({
      patientId: "pt-1",
      patientName: "Test Patient",
      severity: "watcher",
      summary: "Corrected version",
      actionList: [],
      contingency: "",
      toUserId: null,
    });
    expect(second.id).not.toBe(first.id);
    const all = listHandoversForPatient("pt-1");
    expect(all).toHaveLength(2);
    expect(all.find((h) => h.id === first.id)?.summary).toBe("First version");
    expect(all.find((h) => h.id === second.id)?.summary).toBe("Corrected version");
  });
});
