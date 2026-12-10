// H3 — server API token (owner decision D2, 2026-12-10: the Gemini key
// strategy is cancelled; there is no AI provider key anywhere in this app).
//
// The Express server requires a bearer token (CLINPHARM_API_TOKEN) on every
// /api route except the public health probe. The browser client sends it
// from the build-time VITE_CLINPHARM_API_TOKEN when the operator configured
// one for their own local server build. Without it, /api calls fail with
// 401/503 and callers fall back honestly (local synthesis / next source).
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
