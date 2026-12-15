import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  SECURITY_HEADERS,
  HSTS_HEADER_VALUE
} from './src/lib/securityHeaders';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SERVER_VAULT_DIR = '/tmp/clinpharm-books-vault';
const VAULT_RECORDS_DIR = path.join(SERVER_VAULT_DIR, 'records');
const VAULT_INDEX_PATH = path.join(SERVER_VAULT_DIR, 'index.json');

interface VaultBookSummary {
  bookId: string;
  // Legacy provenance field present in bundled vault index/packs;
  // Drive sync is removed and this is never used to fetch anything.
  driveFileId?: string;
  sourceFileName: string;
  displayTitle: string;
  totalPages: number;
  extractedTextPageCount: number;
  blankPageCount: number;
  unprocessedPageCount: number;
  totalChapters: number;
  tablesCount: number;
  fileSize: number;
  sha256: string;
  processingStatus: string;
  sourceType: string;
  syncedAt: string;
}

// ---------------------------------------------------------------------------
// H3 — API security (owner decision D2, 2026-12-10: the Gemini key strategy
// is cancelled; there is no AI provider key anywhere in this app).
//
// * CORS: allow-list only, never `*`. Non-browser clients (no Origin) are
//   unaffected by CORS; the bearer token below is the real gate for them.
// * Auth: every /api route except the public liveness probe
//   (`/api/copilot/health`) requires a bearer token configured via
//   CLINPHARM_API_TOKEN. The token is accepted as
//   `Authorization: Bearer <token>` or `X-ClinPharm-Api-Key: <token>`.
//   When no token is configured
//   the API fails closed (503) instead of serving unauthenticated.
// * Rate limiting: in-memory per-IP buckets, env-tunable for tests.
//   Order matters (review fix, PR #12): auth runs BEFORE the global
//   limiter, so an unauthenticated caller can never exhaust the shared
//   bucket — auth answers 401 first. The public health probe is the only
//   route that is limited before auth, with its own stricter pre-auth
//   bucket (CLINPHARM_PRE_AUTH_RATE_LIMIT_MAX, default 60/15min). The
//   per-IP key comes from req.ip, which trusts X-Forwarded-For only for
//   the configured number of proxy hops (CLINPHARM_TRUST_PROXY, default
//   0 = direct; set 1 behind Cloud Run / a single proxy). The buckets
//   live in process memory only: they do not work across multiple server
//   instances — a multi-instance deployment needs a shared store.
// ---------------------------------------------------------------------------

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'http://localhost',
  'https://localhost',
  'capacitor://localhost'
];

function getConfiguredCorsOrigins(): string[] {
  const raw = (process.env.CLINPHARM_CORS_ORIGINS || '').trim();
  if (!raw) return DEFAULT_CORS_ORIGINS;
  return raw
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getServerApiTokenFromRequest(
  req: express.Request
): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim() || null;
  }
  const apiKeyHeader = req.headers['x-clinpharm-api-key'];
  if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim()) {
    return apiKeyHeader.trim();
  }
  return null;
}


// Failed-auth limiter: only FAILED attempts count, per IP, so credential
// guessing is throttled without letting an unauthenticated caller exhaust
// the authenticated bucket. Env: CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX
// (default 30 per window). A successful auth clears the bucket.
const failedAuthBuckets = new Map<string, { count: number; resetAt: number }>();
function failedAuthRateLimitMax(): number {
  const raw = Number(process.env.CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX || 0);
  return raw > 0 ? raw : 30;
}
function failedAuthBucket(req: express.Request) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  let bucket = failedAuthBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + apiRateLimitWindowMs() };
    failedAuthBuckets.set(key, bucket);
  }
  return { key, bucket };
}

function requireApiAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const configuredToken = (process.env.CLINPHARM_API_TOKEN || '').trim();
  if (!configuredToken) {
    // Fail closed: without a configured token the API serves nothing.
    res.status(503).json({
      error:
        'Server API auth is not configured (CLINPHARM_API_TOKEN is unset); the API refuses all requests until the operator configures a token.',
      code: 'API_AUTH_NOT_CONFIGURED'
    });
    return;
  }
  const { key, bucket } = failedAuthBucket(req);
  if (bucket.count >= failedAuthRateLimitMax()) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: 'Too many failed authentication attempts.',
      code: 'RATE_LIMITED',
      retryAfterSeconds
    });
    return;
  }
  const presented = getServerApiTokenFromRequest(req);
  if (!presented || !constantTimeEqual(presented, configuredToken)) {
    bucket.count += 1;
    res.status(401).json({
      error: 'Unauthorized: a valid server API token is required.',
      code: 'UNAUTHORIZED'
    });
    return;
  }
  failedAuthBuckets.delete(key);
  next();
}

function createRateLimiter(options: {
  max: number;
  windowMs: number;
}): express.RequestHandler {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const now = Date.now();
    if (buckets.size > 1000) {
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
    }
    const key = req.ip || 'unknown';
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > options.max) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((bucket.resetAt - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests: API rate limit exceeded.',
        code: 'RATE_LIMITED',
        retryAfterSeconds
      });
      return;
    }
    next();
  };
}

function apiRateLimitWindowMs(): number {
  const raw = Number(process.env.CLINPHARM_RATE_LIMIT_WINDOW_MS || 0);
  return raw > 0 ? raw : 15 * 60 * 1000;
}

function apiRateLimitMax(): number {
  const raw = Number(process.env.CLINPHARM_RATE_LIMIT_MAX || 0);
  return raw > 0 ? raw : 300;
}

// Review fix (PR #12): the public surface (the health probe) carries its
// OWN stricter pre-auth limiter instead of sharing the global one. The
// global limiter used to run before auth, so any unauthenticated caller
// could exhaust the shared bucket and block everyone; now auth runs first
// and the global limiter only ever sees authenticated traffic.
function preAuthRateLimitMax(): number {
  const raw = Number(process.env.CLINPHARM_PRE_AUTH_RATE_LIMIT_MAX || 0);
  return raw > 0 ? raw : 60;
}

// Review fix (PR #12): how many proxy hops Express trusts when deriving
// req.ip from X-Forwarded-For. Default 0 (direct connection; the header
// is ignored). Behind a single proxy (e.g. Cloud Run) the operator sets
// CLINPHARM_TRUST_PROXY=1 so per-IP buckets are per real client instead
// of one shared bucket keyed on the proxy's address. Set it to the actual
// number of trusted hops — never higher, or a client can spoof its IP.
function trustProxyHops(): number {
  const raw = Number(process.env.CLINPHARM_TRUST_PROXY || 0);
  return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
}

export async function createApp(options?: { serveDistOnly?: boolean }) {
  const app = express();

  // Review fix (PR #12): how many proxy hops to trust for req.ip (see
  // trustProxyHops()). Must be set before any rate limiter reads req.ip.
  app.set('trust proxy', trustProxyHops());

  // Security headers on every response (CSP + clickjacking/sniffing/
  // referrer/permissions hardening; see src/lib/securityHeaders.ts).
  // The CSP header itself is production/static only: in dev, Vite HMR
  // injects an inline React-refresh preamble and a ws:// client that a
  // script-src 'self' policy would break. Built Pages/APK copies get the
  // same policy via the build-time <meta> tag in vite.config.ts.
  const serveStaticHeaders =
    options?.serveDistOnly === true || process.env.NODE_ENV === 'production';
  app.use((req, res, next) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (name === 'Content-Security-Policy' && !serveStaticHeaders) continue;
      res.setHeader(name, value);
    }
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim();
    if (req.secure || forwardedProto === 'https') {
      res.setHeader('Strict-Transport-Security', HSTS_HEADER_VALUE);
    }
    next();
  });

  // CORS allow-list only (H3): the previous `*` let any website call the
  // API from a browser. Same-origin clients send no cross-origin Origin;
  // the allow-list covers local dev, the Capacitor WebView origin, and any
  // operator-configured origins via CLINPHARM_CORS_ORIGINS.
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && getConfiguredCorsOrigins().includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-ClinPharm-Api-Key'
      );
      res.setHeader(
        'Access-Control-Expose-Headers',
        'X-File-Sha256, Content-Length'
      );
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '12mb' }));

  // Public liveness probe — deliberately NOT behind auth: it reveals no
  // data and no key material, and clients use it to detect whether this
  // server is reachable. It reports the real state
  // honestly (H3): live AI is gone (owner decision D2), so liveAiReady
  // is false and hasApiKey is false.
  //
  // Review fix (PR #12): the probe carries its own stricter pre-auth
  // limiter (default 60/15min) instead of the global one.
  app.get(
    '/api/copilot/health',
    createRateLimiter({ max: preAuthRateLimitMax(), windowMs: apiRateLimitWindowMs() }),
    (_req, res) => {
      res.json({
        ok: true,
        liveAiReady: false,
        aiAvailable: false,
        hasApiKey: false,
        aiProvider: 'none',
        mode: 'Local reference only — live AI disabled by owner decision (D2)',
        libraryBooksCount: 7,
        libraryChaptersCount: 47
      });
    }
  );

  // Auth on every remaining /api route (H3). Registered after the health
  // probe so the probe stays public, and BEFORE the global rate limiter
  // (review fix, PR #12): an unauthenticated caller must get 401 from
  // auth — a cheap constant-time compare — and can never exhaust the
  // shared rate-limit bucket. Everything below inherits auth, including
  // the /api 404 handler.
  app.use('/api', requireApiAuth);

  // Global per-IP rate limit on every authenticated /api route.
  app.use(
    '/api',
    createRateLimiter({ max: apiRateLimitMax(), windowMs: apiRateLimitWindowMs() })
  );

  // Copilot chat (H3 + owner decision D2): the live Gemini backend is
  // removed entirely — there is no AI provider key in this app. The
  // endpoint fails honestly (503) instead of faking a live answer; the
  // client falls back to its in-app local reference synthesis, and the
  // offline bot is a separate future item. Auth + rate limiting above
  // still apply, so an unauthenticated or over-limit call is rejected
  // before this handler runs.
  app.post('/api/copilot/chat', (req, res) => {
    const { query } = (req.body || {}) as { query?: string };
    if (!query || !query.trim()) {
      res.status(400).json({ error: 'Query is required' });
      return;
    }
    res.status(503).json({
      error:
        'Live AI is unavailable: the Gemini service was removed by owner decision (D2). Use the in-app local reference synthesis instead; a fully offline bot is planned as a separate item.',
      code: 'AI_UNAVAILABLE',
      liveAi: false
    });
  });

  // Serve list of pre-indexed full medical textbooks stored in the server vault (/tmp/clinpharm-books-vault or public/books-vault)
  app.get('/api/books/server-vault', (_req, res) => {
    try {
      const bundledIndexPath = path.join(__dirname, 'public', 'books-vault', 'index.json');
      if (fs.existsSync(VAULT_INDEX_PATH)) {
        const indexRaw = fs.readFileSync(VAULT_INDEX_PATH, 'utf8');
        const parsed = JSON.parse(indexRaw) as VaultBookSummary[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          res.json({ ok: true, books: parsed });
          return;
        }
      }
      if (fs.existsSync(bundledIndexPath)) {
        const indexRaw = fs.readFileSync(bundledIndexPath, 'utf8');
        const parsed = JSON.parse(indexRaw) as VaultBookSummary[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          res.json({ ok: true, books: parsed });
          return;
        }
      }
      if (!fs.existsSync(VAULT_RECORDS_DIR)) {
        res.json({ ok: true, books: [] });
        return;
      }
      const files = fs.readdirSync(VAULT_RECORDS_DIR).filter(f => f.endsWith('.json'));
      const books: VaultBookSummary[] = [];
      for (const file of files) {
        try {
          const fullPath = path.join(VAULT_RECORDS_DIR, file);
          const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
          books.push({
            bookId: raw.bookId || file.replace(/\.json$/, ''),
            driveFileId: raw.driveFileId || '',
            sourceFileName: raw.sourceFileName || raw.fileName || file,
            displayTitle: raw.displayTitle || raw.sourceFileName || file,
            totalPages: raw.totalPages || raw.originalPageCount || 0,
            extractedTextPageCount: raw.extractedTextPageCount || 0,
            blankPageCount: raw.blankPageCount || 0,
            unprocessedPageCount: raw.unprocessedPageCount || 0,
            totalChapters: raw.totalChapters || (Array.isArray(raw.chapters) ? raw.chapters.length : 0),
            tablesCount: Array.isArray(raw.structuredTables) ? raw.structuredTables.length : 0,
            fileSize: raw.fileSize || raw.originalFileSize || 0,
            sha256: raw.sha256 || '',
            processingStatus: raw.processingStatus || 'verified_complete',
            sourceType: raw.sourceType || 'local_file_pdf',
            syncedAt: raw.syncedAt || new Date().toISOString()
          });
        } catch {
          // ignore malformed file
        }
      }
      res.json({ ok: true, books });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to list server vault books'
      });
    }
  });

  // Stream a specific pre-indexed full book record by bookId
  app.get('/api/books/server-vault/:bookId', (req, res) => {
    try {
      const bookId = String(req.params.bookId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const recordPath = path.join(VAULT_RECORDS_DIR, `${bookId}.json`);
      const bundledPackPath = path.join(__dirname, 'public', 'books-vault', `${bookId}.pack`);
      if (bookId && fs.existsSync(recordPath)) {
        const stat = fs.statSync(recordPath);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Length', String(stat.size));
        fs.createReadStream(recordPath).pipe(res);
        return;
      }
      if (bookId && fs.existsSync(bundledPackPath)) {
        // Stream decompression instead of readFileSync + gunzipSync: large packs must
        // not block the Node event loop or require a second full-size JSON buffer.
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'private, max-age=300');
        const source = fs.createReadStream(bundledPackPath);
        const gunzip = zlib.createGunzip();
        const failStream = (error: Error) => {
          console.error(`Failed to stream vault pack "${bookId}":`, error.message);
          if (!res.headersSent) {
            res.status(500).json({ ok: false, error: 'Failed to decompress server vault book.' });
          } else {
            res.destroy(error);
          }
        };
        source.on('error', failStream);
        gunzip.on('error', failStream);
        source.pipe(gunzip).pipe(res);
        return;
      }
      res.status(404).json({ ok: false, error: `Pre-indexed book "${bookId}" not found in server vault.` });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to stream server vault book'
      });
    }
  });

  // Ensure unmatched /api/* routes always return JSON and never HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  const isProdOrStatic =
    options?.serveDistOnly === true || process.env.NODE_ENV === 'production';

  if (!isProdOrStatic) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndex = path.join(distPath, 'index.html');
    const rootIndex = path.resolve(__dirname, 'index.html');

    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
    }

    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.sendFile(rootIndex);
      }
    });
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  // H3: bind loopback by default — the server is a local/dev server and
  // must not listen on every interface unless the operator explicitly
  // opts in with HOST. Auth (CLINPHARM_API_TOKEN) is still required.
  const host = process.env.HOST || '127.0.0.1';
  if (!process.env.CLINPHARM_API_TOKEN) {
    console.warn(
      'WARNING: CLINPHARM_API_TOKEN is not set — /api routes (except the public health probe) will return 503 until the operator configures a token.'
    );
  }
  console.log(
    `Trust proxy hops: ${trustProxyHops()} (CLINPHARM_TRUST_PROXY; set 1 behind Cloud Run / a single proxy, 0 for a direct connection).`
  );
  app.listen(PORT, host, () => {
    console.log(`Server listening on http://${host}:${PORT}`);
  });
}

if (process.env.VITEST !== 'true') {
  void startServer();
}


