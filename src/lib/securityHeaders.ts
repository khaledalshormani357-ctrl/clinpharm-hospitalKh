// Security headers / Content-Security-Policy (single source of truth).
//
// Used by:
//  - server.ts  -> real HTTP response headers (Express, production/static)
//  - vite.config.ts -> build-time <meta http-equiv="Content-Security-Policy">
//    injected into dist/index.html, which is the only CSP channel GitHub
//    Pages and the Capacitor APK WebView have (neither can set headers).
//  - public/_headers -> same values for hosts that honour it
//    (Cloudflare/Netlify). GitHub Pages ignores _headers; do not rely on it.
//
// Policy notes (verified against the code, 2026-12-15):
//  - Fonts are self-hosted (public/fonts, @font-face in src/index.css):
//    font-src 'self' data: is enough; no Google Fonts origin needed.
//  - React/motion inline style attributes require style-src 'unsafe-inline'.
//    Scripts stay 'self' only: no inline script, no 'unsafe-eval'.
//    'wasm-unsafe-eval' covers pdfjs/unrar WebAssembly without eval().
//  - pdfjs worker is bundled same-origin; the code keeps an unpkg fallback
//    (PdfPageCanvasViewer/fullBookEngine), so worker-src allows unpkg.
//    Removing that fallback would let us drop the unpkg origin entirely.
//  - connect-src stays https:/wss: because Firebase Auth, Google Drive
//    (googleapis.com) and the operator-configured Supabase project origin
//    (VITE_SUPABASE_URL, decision D3 still open) are not fixed in code.
//    Tighten to named origins once D3 fixes the live backend.
//  - script-src allows apis.google.com: the Firebase Auth SDK may load
//    Google's api.js during signInWithPopup; blocking it would break login.
//  - frame-src: Firebase Auth handler iframe (authDomain) + Google accounts.
//    The OAuth bridge itself is a popup + postMessage (PR #18), which CSP
//    does not govern; COOP is same-origin-allow-popups so window.opener
//    keeps working for that bridge and for signInWithPopup.
//  - frame-ancestors 'none' + X-Frame-Options DENY: the app is never meant
//    to be embedded. frame-ancestors is header-only (ignored in <meta>),
//    so the meta variant omits it instead of emitting an ignored directive.

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "worker-src 'self' blob: https://unpkg.com",
  "child-src 'self' blob:",
  "frame-src https://gen-lang-client-0487905478.firebaseapp.com https://accounts.google.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  "media-src 'self' blob: data:"
].join('; ');

/** CSP for the build-time <meta> tag: header-only directives removed. */
export const META_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.split('; ')
  .filter(directive => !directive.startsWith('frame-ancestors'))
  .join('; ');

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), clipboard-write=(self), fullscreen=(self)',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'X-Permitted-Cross-Domain-Policies': 'none'
};

/** HSTS is only meaningful (and only honoured) over HTTPS. */
export const HSTS_HEADER_VALUE = 'max-age=31536000; includeSubDomains';
