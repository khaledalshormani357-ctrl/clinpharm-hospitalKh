import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./localAuth", () => ({
  getSessionClinician: vi.fn(),
  isAuthenticated: vi.fn(() => false),
}));

// The audit log's persistence is window-gated in usersManager and the
// vitest environment is node, so audit entries never reach localStorage
// here. Wrap the real appendSystemAuditLog so the audit TEXT can still
// be asserted from the recorded calls; every other usersManager export
// stays real (the ward tests need the real users directory).
vi.mock("./usersManager", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("./usersManager")>();
  const wrapped = vi.fn((...args: Parameters<typeof actual.appendSystemAuditLog>) =>
    actual.appendSystemAuditLog(...args)
  );
  return { ...actual, appendSystemAuditLog: wrapped };
});

import { getSessionClinician } from "./localAuth";
import { appendSystemAuditLog } from "./usersManager";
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
  vi.mocked(appendSystemAuditLog).mockClear();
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

  it("a coalesced update by a later clinician keeps the ORIGINAL author (review item 8) and records the editor in lastModifiedBy", () => {
    mockSession.mockReturnValue(CLINICIAN_A);
    syncQueue.enqueue({
      id: "case-pt-9",
      entityId: "pt-9",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "pt-9", title: "v1" },
    });
    const before = syncQueue.list()[0];
    mockSession.mockReturnValue(CLINICIAN_B);
    const merged = syncQueue.enqueue({
      id: "case-pt-9",
      entityId: "pt-9",
      operation: "update",
      table: "clinical_cases",
      payload: { title: "v2" },
    });
    expect(merged).toHaveLength(1);
    // The merge must NOT re-attribute the originally queued operation.
    expect(merged[0].authorId).toBe("user-a");
    expect(merged[0].lastModifiedBy).toBe("user-b");
    expect(merged[0].createdAt).toBe(before.createdAt);
    expect(merged[0].payload.title).toBe("v2");
    expect(merged[0].version).toBe(2);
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

describe("H1 review items 4–8 + audit names", () => {
  const handoverInput = {
    patientId: "pt-1",
    patientName: "Test Patient",
    severity: "watcher" as const,
    summary: "Stable overnight, watch SCr.",
    actionList: ["Recheck SCr in the morning"],
    contingency: "If SCr rises above 2.0 then hold the next dose.",
    toUserId: null,
  };

  // Seeded users (src/lib/usersManager.ts DEFAULT_HOSPITAL_USERS):
  // Sarah covers ICU only, Ahmed covers CCU + InternalMedicine.
  const CLINICIAN_SARAH = {
    userId: "user-pharm-sarah",
    nameAr: "د. سارة المنصوري",
    nameEn: "Dr. Sarah Al-Mansouri",
    role: "clinical_pharmacist",
  };
  const CLINICIAN_AHMED = {
    userId: "user-pharm-ahmed",
    nameAr: "د. أحمد الكحلاني",
    nameEn: "Dr. Ahmed Al-Kahlani",
    role: "clinical_pharmacist",
  };
  const CLINICIAN_REEM = {
    userId: "user-pharm-reem",
    nameAr: "د. ريم الحمادي",
    nameEn: "Dr. Reem Al-Hammadi",
    role: "clinical_pharmacist",
  };
  const CLINICIAN_TARIQ = {
    userId: "user-phys-tariq",
    nameAr: "د. طارق السامعي",
    nameEn: "Dr. Tariq Al-Samei",
    role: "attending_physician",
  };

  describe("item 5 — acknowledgement is receiver-only", () => {
    it("rejects acknowledgement by the author of their own handover", () => {
      const created = createHandover(handoverInput);
      expect(() => acknowledgeHandover(created.id)).toThrow(
        /author cannot acknowledge their own handover/
      );
      expect(listOpenHandovers()).toHaveLength(1);
    });

    it("rejects acknowledgement by a clinician who is not the designated receiver", () => {
      const created = createHandover({ ...handoverInput, toUserId: "user-b" });
      mockSession.mockReturnValue(CLINICIAN_TARIQ);
      expect(() => acknowledgeHandover(created.id)).toThrow(
        /Only the designated receiver/
      );
      expect(listOpenHandovers()).toHaveLength(1);
    });

    it("accepts acknowledgement by the designated receiver", () => {
      const created = createHandover({ ...handoverInput, toUserId: "user-b" });
      mockSession.mockReturnValue(CLINICIAN_B);
      const acked = acknowledgeHandover(created.id);
      expect(acked.status).toBe("acknowledged");
      expect(acked.acknowledgedByUserId).toBe("user-b");
    });

    it("accepts acknowledgement by any clinician except the author when no receiver is named", () => {
      const created = createHandover(handoverInput);
      mockSession.mockReturnValue(CLINICIAN_TARIQ);
      const acked = acknowledgeHandover(created.id);
      expect(acked.status).toBe("acknowledged");
      expect(acked.acknowledgedByUserId).toBe("user-phys-tariq");
    });

    it("refuses to create a handover whose receiver is the author themselves", () => {
      expect(() =>
        createHandover({ ...handoverInput, toUserId: "user-a" })
      ).toThrow(/cannot name themselves as the receiver/);
      expect(listAllHandovers()).toHaveLength(0);
    });
  });

  describe("item 6 — ward-scoped reads", () => {
    it("stamps the patient's ward at creation and shows it only to the same ward", () => {
      mockSession.mockReturnValue(CLINICIAN_SARAH);
      const created = createHandover({ ...handoverInput, ward: "ICU" });
      expect(created.ward).toBe("ICU");
      expect(listAllHandovers()).toHaveLength(1);

      // Ahmed covers CCU + InternalMedicine — an ICU handover is hidden.
      mockSession.mockReturnValue(CLINICIAN_AHMED);
      expect(listAllHandovers()).toHaveLength(0);
      expect(listOpenHandovers()).toHaveLength(0);
      expect(listHandoversForPatient("pt-1")).toHaveLength(0);

      // Tariq covers ICU — visible again.
      mockSession.mockReturnValue(CLINICIAN_TARIQ);
      expect(listAllHandovers()).toHaveLength(1);
    });

    it("the author still sees their own handover in another ward", () => {
      mockSession.mockReturnValue(CLINICIAN_SARAH);
      createHandover({ ...handoverInput, ward: "CCU" });
      expect(listAllHandovers()).toHaveLength(1);
    });

    it("the designated receiver still sees a handover in another ward", () => {
      mockSession.mockReturnValue(CLINICIAN_SARAH);
      createHandover({
        ...handoverInput,
        ward: "ICU",
        toUserId: "user-pharm-reem",
      });
      // Reem covers Pediatrics only — but she is the named receiver.
      mockSession.mockReturnValue(CLINICIAN_REEM);
      expect(listAllHandovers()).toHaveLength(1);
    });

    it("a legacy handover with no ward stays visible to any signed-in clinician", () => {
      // user-a has no wards in the directory: no ward passed, no
      // single-ward fallback, so the handover carries ward null.
      const created = createHandover(handoverInput);
      expect(created.ward).toBeNull();
      mockSession.mockReturnValue(CLINICIAN_AHMED);
      expect(listAllHandovers()).toHaveLength(1);
    });

    it("falls back to the author's single ward when no ward is passed", () => {
      mockSession.mockReturnValue(CLINICIAN_SARAH);
      const created = createHandover(handoverInput);
      expect(created.ward).toBe("ICU");

      // Ahmed covers two wards — no single ward to fall back to.
      mockSession.mockReturnValue(CLINICIAN_AHMED);
      const second = createHandover({ ...handoverInput, patientId: "pt-2" });
      expect(second.ward).toBeNull();
    });

    it("shows nothing with no session", () => {
      createHandover(handoverInput);
      mockSession.mockReturnValue(null);
      expect(listAllHandovers()).toHaveLength(0);
      expect(listOpenHandovers()).toHaveLength(0);
      expect(listHandoversForPatient("pt-1")).toHaveLength(0);
    });
  });

  describe("item 4 — a handover survives its patient's deletion (null patient_id)", () => {
    it("create still requires a patient", () => {
      expect(() => createHandover({ ...handoverInput, patientId: null })).toThrow(
        /requires a patient/
      );
    });

    it("a stored handover with a null patient id is listed and never crashes a patient query", () => {
      const created = createHandover(handoverInput);
      const stored = JSON.parse(
        localStorage.getItem(HANDOVER_STORAGE_KEY) || "[]"
      ) as { patientId: string | null }[];
      stored[0].patientId = null;
      localStorage.setItem(HANDOVER_STORAGE_KEY, JSON.stringify(stored));

      expect(listAllHandovers()).toHaveLength(1);
      expect(listAllHandovers()[0].id).toBe(created.id);
      expect(listAllHandovers()[0].patientId).toBeNull();
      expect(listHandoversForPatient("pt-1")).toHaveLength(0);
    });
  });

  describe("audit names — audit text carries the patient ID, never the name", () => {
    it("handover create + acknowledge audit entries contain the patient ID and no patient name", () => {
      const created = createHandover(handoverInput);
      mockSession.mockReturnValue(CLINICIAN_B);
      acknowledgeHandover(created.id);

      const auditSpy = vi.mocked(appendSystemAuditLog);
      const handoverCalls = auditSpy.mock.calls.filter(
        (call) => call[2] === "HANDOVER"
      );
      expect(handoverCalls.length).toBeGreaterThanOrEqual(2);
      for (const [actionAr, actionEn] of handoverCalls) {
        expect(`${actionAr} ${actionEn}`).toContain("ID: pt-1");
        expect(`${actionAr} ${actionEn}`).not.toContain("Test Patient");
      }
    });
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
