/**
 * H3 server-security tests (live loopback, owner decision D2: no Gemini).
 *
 * The Express app is bound to 127.0.0.1 on an ephemeral port; nothing
 * leaves the machine. The token below is a test-only random value, never a
 * real credential. `startServer` is not used (it is guarded by
 * `process.env.VITEST !== 'true'` in server.ts), so importing the module
 * never binds a port by itself.
 *
 * Coverage (one test per route/behaviour):
 * - `/api/copilot/health` is public and honest: live AI is unavailable.
 * - `/api/copilot/chat`, `/api/books/server-vault/reseed`,
 *   `/api/drive/fetch-pdf`, vault list and `:bookId` reject unauthenticated
 *   requests with 401, and refuse everything with 503 while no token is
 *   configured (fail closed).
 * - Authenticated chat fails honestly with 503 (AI_UNAVAILABLE) instead of
 *   faking a live answer; the drive proxy validates input (400) before any
 *   upstream fetch.
 * - CORS reflects only allow-listed origins, never `*`.
 * - The per-IP rate limiter answers 429 with `Retry-After` past the limit.
 * - The removed OCR route (`/api/books/ocr-page`) is gone (404).
 *
 * The authenticated reseed call itself is deliberately NOT exercised: it
 * triggers `ensureServerVaultSeeded()`, which reaches out to Drive. Auth
 * on that route is proven by its 401 (same shared middleware as the other
 * routes, which are exercised with and without a token).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Express } from "express";
import type { Server } from "node:http";
import { createApp } from "./server";

const TEST_TOKEN = "h3-loopback-test-token";

const authHeaders = { "X-ClinPharm-Api-Key": TEST_TOKEN };

let baseUrl = "";
let server: Server | null = null;

async function listenOnLoopback(
  app: Express
): Promise<{ server: Server; baseUrl: string }> {
  const srv = await new Promise<Server>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const address = srv.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return { server: srv, baseUrl: `http://127.0.0.1:${port}` };
}

function closeServer(srv: Server | null): Promise<void> {
  return new Promise((resolve) => {
    if (!srv) return resolve();
    srv.close(() => resolve());
  });
}

describe("H3 server security (live loopback)", () => {
  beforeAll(async () => {
    process.env.CLINPHARM_API_TOKEN = TEST_TOKEN;
    const app = await createApp({ serveDistOnly: true });
    const started = await listenOnLoopback(app);
    server = started.server;
    baseUrl = started.baseUrl;
  });

  afterAll(async () => {
    await closeServer(server);
    server = null;
    delete process.env.CLINPHARM_API_TOKEN;
  });

  it("health probe is public and reports live AI as unavailable (D2)", async () => {
    const res = await fetch(`${baseUrl}/api/copilot/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.liveAiReady).toBe(false);
    expect(body.aiAvailable).toBe(false);
    expect(body.hasApiKey).toBe(false);
    expect(body.aiProvider).toBe("none");
  });

  it("rejects unauthenticated chat with 401", async () => {
    const res = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "renal dose" }),
    });
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe("UNAUTHORIZED");
  });

  it("rejects unauthenticated vault reseed with 401", async () => {
    const res = await fetch(`${baseUrl}/api/books/server-vault/reseed`, {
      method: "POST",
    });
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe("UNAUTHORIZED");
  });

  it("rejects unauthenticated Drive proxy with 401", async () => {
    const res = await fetch(`${baseUrl}/api/drive/fetch-pdf?fileId=1yKRfJ3jcIXqmT5kQ6DL8OXE0Ab6mhgwR`);
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe("UNAUTHORIZED");
  });

  it("rejects unauthenticated vault list and book fetch with 401", async () => {
    const list = await fetch(`${baseUrl}/api/books/server-vault`);
    expect(list.status).toBe(401);
    const book = await fetch(`${baseUrl}/api/books/server-vault/dipiro-13th-ed`);
    expect(book.status).toBe(401);
  });

  it("rejects a wrong token with 401", async () => {
    const res = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ClinPharm-Api-Key": "wrong-token",
      },
      body: JSON.stringify({ query: "renal dose" }),
    });
    expect(res.status).toBe(401);
  });

  it("authenticated chat fails honestly with 503 (AI_UNAVAILABLE), never a fake answer", async () => {
    const res = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ query: "renal dose" }),
    });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.code).toBe("AI_UNAVAILABLE");
    expect(body.liveAi).toBe(false);
  });

  it("authenticated chat without a query is a 400, not a 503", async () => {
    const res = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ query: "   " }),
    });
    expect(res.status).toBe(400);
  });

  it("authenticated Drive proxy validates the fileId (400) before any upstream fetch", async () => {
    const res = await fetch(`${baseUrl}/api/drive/fetch-pdf?fileId=bad`, {
      headers: authHeaders,
    });
    expect(res.status).toBe(400);
  });

  it("authenticated vault list reads locally and unknown books 404", async () => {
    const list = await fetch(`${baseUrl}/api/books/server-vault`, {
      headers: authHeaders,
    });
    expect(list.status).toBe(200);
    const body = await list.json();
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.books)).toBe(true);
    const missing = await fetch(`${baseUrl}/api/books/server-vault/no-such-book`, {
      headers: authHeaders,
    });
    expect(missing.status).toBe(404);
  });

  it("the removed OCR route is gone (404)", async () => {
    const res = await fetch(`${baseUrl}/api/books/ocr-page`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(404);
  });

  it("CORS reflects only allow-listed origins, never *", async () => {
    const evil = await fetch(`${baseUrl}/api/copilot/health`, {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example" },
    });
    expect(evil.status).toBe(204);
    expect(evil.headers.get("access-control-allow-origin")).toBeNull();
    const allowed = await fetch(`${baseUrl}/api/copilot/health`, {
      method: "OPTIONS",
      headers: { Origin: "http://localhost:5173" },
    });
    expect(allowed.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173"
    );
  });

  it("refuses all /api requests with 503 while no token is configured (fail closed)", async () => {
    const saved = process.env.CLINPHARM_API_TOKEN;
    delete process.env.CLINPHARM_API_TOKEN;
    try {
      const res = await fetch(`${baseUrl}/api/copilot/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ query: "renal dose" }),
      });
      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe("API_AUTH_NOT_CONFIGURED");
    } finally {
      process.env.CLINPHARM_API_TOKEN = saved;
    }
  });

  it("rate limit answers 429 with Retry-After past the limit", async () => {
    // A second app with a tiny limit so the test stays fast; its buckets
    // are independent of the main app's.
    process.env.CLINPHARM_RATE_LIMIT_MAX = "3";
    process.env.CLINPHARM_RATE_LIMIT_WINDOW_MS = "60000";
    const app = await createApp({ serveDistOnly: true });
    const started = await listenOnLoopback(app);
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 4; i++) {
        const res = await fetch(`${started.baseUrl}/api/copilot/health`);
        statuses.push(res.status);
        if (i === 3) {
          expect(res.status).toBe(429);
          expect(res.headers.get("retry-after")).toBeTruthy();
          expect((await res.json()).code).toBe("RATE_LIMITED");
        } else {
          expect(res.status).toBe(200);
        }
      }
      expect(statuses).toEqual([200, 200, 200, 429]);
    } finally {
      delete process.env.CLINPHARM_RATE_LIMIT_MAX;
      delete process.env.CLINPHARM_RATE_LIMIT_WINDOW_MS;
      await closeServer(started.server);
    }
  });
});
