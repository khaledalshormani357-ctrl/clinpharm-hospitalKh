import { describe, it, expect, beforeEach, vi } from "vitest";

const { mockSupabase } = vi.hoisted(() => ({
  mockSupabase: {
    auth: {
      signUp: vi.fn(async () => ({ data: { user: { id: "new-user" } }, error: null })),
      signInWithPassword: vi.fn(async () => ({
        data: { user: { id: "restored-user" }, session: { user: { id: "restored-user" } } },
        error: null,
      })),
      signOut: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      getSession: vi.fn(async () => ({
        data: { session: { user: { id: "restored-user" } } },
        error: null,
      })),
    },
  },
}));

vi.mock("./supabase/client", () => ({ supabase: mockSupabase }));

import { authService, hasRestoredSession, resetPasswordRedirect } from "./supabase/auth";
import { syncQueue } from "./supabase/syncQueue";
import { createPin, hasPin, signInWithPin, signOutLocal } from "./localAuth";

const storageMock: Record<string, string> = {};
if (typeof globalThis.localStorage === "undefined") {
  (globalThis as any).localStorage = {
    getItem: (key: string) => storageMock[key] ?? null,
    setItem: (key: string, value: string) => {
      storageMock[key] = String(value);
    },
    removeItem: (key: string) => {
      delete storageMock[key];
    },
    clear: () => {
      Object.keys(storageMock).forEach((k) => delete storageMock[k]);
    },
  };
}

describe("Supabase auth flow helpers & Safe Sign-Out Safeguards", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    if (typeof localStorage.clear === "function") localStorage.clear();
    if (typeof sessionStorage !== "undefined" && typeof sessionStorage.clear === "function") sessionStorage.clear();
    signOutLocal();
    syncQueue.clear();
    // Phase 2 (H1): syncQueue.enqueue() now requires an authenticated local
    // session. Sign in as the admin (idempotent — the PIN survives across
    // tests in this file when the user store is in-memory).
    const adminId = "user-admin-khaled-shormani";
    if (!hasPin(adminId)) await createPin(adminId, "123456");
    const res = await signInWithPin(adminId, "123456");
    expect(res.ok).toBe(true);
  });

  it("recognizes a restored session only when a user id exists", () => {
    expect(hasRestoredSession({ user: { id: "user-1" } })).toBe(true);
    expect(hasRestoredSession(null)).toBe(false);
    expect(hasRestoredSession({ user: {} })).toBe(false);
  });

  it("builds a deterministic reset-password redirect", () => {
    expect(resetPasswordRedirect("https://clinpharm.example")).toBe(
      "https://clinpharm.example/reset-password"
    );
  });

  it("rejects short passwords before calling Supabase", async () => {
    await expect(authService.signUp("a@b.co", "short")).rejects.toThrow(/at least 12/);
    expect(mockSupabase.auth.signUp).not.toHaveBeenCalled();
  });

  it("calls the real Auth session and reset-password methods", async () => {
    const sessionResult = await authService.getSession();
    expect(sessionResult?.data.session?.user.id).toBe("restored-user");
    await authService.resetPassword("pharmacist@example.com");
    expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "pharmacist@example.com",
      { redirectTo: "http://localhost:3000/reset-password" }
    );
  });

  it("blocks silent data loss on signOut when pending operations exist", async () => {
    syncQueue.enqueue({
      id: "case-999",
      entityId: "999",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "999", title: "Unsynced ICU Assessment" },
    });

    expect(syncQueue.hasPendingSync()).toBe(true);

    // Call signOut without force
    const result = await authService.signOut({ force: false });

    // Should indicate pending operations and require explicit confirmation
    expect(result.hasPending).toBe(true);
    expect(result.pendingCount).toBe(1);
    expect(result.requiresConfirmation).toBe(true);

    // Queue must NOT have been silently wiped
    expect(syncQueue.list()).toHaveLength(1);
    expect(mockSupabase.auth.signOut).not.toHaveBeenCalled();
  });

  it("safely archives pending items and restores them upon re-authentication", async () => {
    syncQueue.enqueue({
      id: "case-888",
      entityId: "888",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "888", title: "Emergency Medication Order" },
    });

    // Phase 2 (H1): the local PIN session is authoritative for the archive
    // key at sign-out. This test exercises the Supabase-identity restore
    // path (mock user "restored-user"), so the local session is cleared
    // first — otherwise signOut archives under the local admin id and the
    // Supabase signIn below restores a different (empty) archive key.
    // The local-identity round-trip is covered by the next test.
    signOutLocal();

    // Forced signOut with default archivePending=true
    const result = await authService.signOut({ force: true, archivePending: true });

    expect(result.hasPending).toBe(false);
    expect(syncQueue.list()).toHaveLength(0);
    expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1);

    // Sign back in as restored-user -> should restore the archived queue item
    await authService.signIn("pharmacist@example.com", "ValidPass12345!");
    expect(syncQueue.list()).toHaveLength(1);
    expect(syncQueue.list()[0].payload.title).toBe("Emergency Medication Order");
  });

  it("archives under the local PIN session identity and restores it on PIN re-sign-in", async () => {
    syncQueue.enqueue({
      id: "case-777",
      entityId: "777",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "777", title: "Local-identity archive round-trip" },
    });

    // signOut archives under the local session clinician (admin, from
    // beforeEach) and clears the session; the purge keeps that user's own
    // archive.
    const result = await authService.signOut({ force: true, archivePending: true });
    expect(result.hasPending).toBe(false);
    expect(syncQueue.list()).toHaveLength(0);

    // PIN re-sign-in restores the same user's archive, under the ORIGINAL
    // author — never re-attributed to whoever signs in next.
    const reSignIn = await signInWithPin("user-admin-khaled-shormani", "123456");
    expect(reSignIn.ok).toBe(true);
    expect(syncQueue.list()).toHaveLength(1);
    expect(syncQueue.list()[0].payload.title).toBe("Local-identity archive round-trip");
    expect(syncQueue.list()[0].authorId).toBe("user-admin-khaled-shormani");
  });

  it("sign-out probe does not burn sync attempts (review item 7)", async () => {
    syncQueue.enqueue({
      id: "case-7777",
      entityId: "7777",
      operation: "create",
      table: "clinical_cases",
      payload: { id: "7777", title: "Sign-out probe must not burn attempts" },
    });

    // Forced signOut with default archivePending=true. The Supabase
    // client is mocked (truthy), so signOut attempts a flush with the
    // known-absent executor before archiving.
    const result = await authService.signOut({ force: true, archivePending: true });

    // The sign-out result is a union over its branches; the probe
    // outcome fields only exist on the completed-sign-out branch.
    const probe = result as unknown as {
      syncAttempted?: boolean;
      syncSucceeded?: boolean;
    };
    expect(probe.syncAttempted).toBe(true);
    expect(probe.syncSucceeded).toBe(false);
    expect(syncQueue.list()).toHaveLength(0);

    // The archived item still has 0 attempts — the failed probe recorded
    // its error honestly (lastError) without consuming the retry budget.
    const archived = JSON.parse(
      localStorage.getItem("clinpharm-unsynced-archive-user-admin-khaled-shormani") ||
        "[]"
    ) as { attempts?: number; lastError?: string }[];
    expect(archived).toHaveLength(1);
    expect(archived[0].attempts).toBe(0);
    expect(archived[0].lastError).toMatch(/No live sync executor/);
  });
});
