// H3 — server API token (owner decision D2, 2026-12-10: the Gemini key
// strategy is cancelled; there is no AI provider key anywhere in this app).
//
// The Express server requires a bearer token (CLINPHARM_API_TOKEN) on every
// /api route except the public health probe. The browser client sends it
// from the build-time VITE_CLINPHARM_API_TOKEN when the operator configured
// one for their own local server build. Without it, /api calls fail with
// 401/503 and callers fall back honestly (local synthesis / next source).
//
// HONEST LIMIT (review fix, PR #12): VITE_CLINPHARM_API_TOKEN is baked
// into the built JavaScript at build time, so anyone who can read the
// bundle — or unpack the APK — can read the token. A shared token in a
// public build is NOT a secret and its protection is illusory. This
// mechanism is only appropriate for a locally-built operator copy that
// talks to the operator's own server (and .env.example says the same:
// never set it for public static builds). The real fix is per-user
// authentication (verify a Firebase ID token on the server, one identity
// per clinician) — planned, not yet implemented; see the remediation
// plan's H3+H6 execution-log entry.
//
// The token travels on `X-ClinPharm-Api-Key` (not `Authorization`): the
// Drive proxy keeps `Authorization` for the caller's Google token, so the
// server token needs a separate header. The server accepts either header.

export function getServerApiToken(): string | null {
  const token = (
    import.meta.env?.VITE_CLINPHARM_API_TOKEN as string | undefined
  )?.trim();
  return token || null;
}

export function serverApiHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  const token = getServerApiToken();
  return {
    ...(extra || {}),
    ...(token ? { 'X-ClinPharm-Api-Key': token } : {})
  };
}
