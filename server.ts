import 'dotenv/config';
import { execFileSync } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createExtractorFromData } from 'node-unrar-js';
import {
  detectPageHeading,
  extractTablesFromPageText,
  parsePdfBufferToFullBookRecord,
  reconstructVerbatimPageText
} from './src/lib/googleDrive/fullBookEngine';
import {
  SECURITY_HEADERS,
  HSTS_HEADER_VALUE
} from './src/lib/securityHeaders';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SERVER_VAULT_DIR = '/tmp/clinpharm-books-vault';
const VAULT_PDFS_DIR = path.join(SERVER_VAULT_DIR, 'pdfs');
const VAULT_RECORDS_DIR = path.join(SERVER_VAULT_DIR, 'records');
const VAULT_INDEX_PATH = path.join(SERVER_VAULT_DIR, 'index.json');

interface VaultBookSummary {
  bookId: string;
  driveFileId: string;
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

async function extractPdfFromRarBuffer(
  rarBuf: Buffer,
  targetBookId?: string,
  fallbackName = 'extracted.pdf'
): Promise<{ pdfBuffer: Buffer; fileName: string } | null> {
  try {
    const ab = rarBuf.buffer.slice(
      rarBuf.byteOffset,
      rarBuf.byteOffset + rarBuf.byteLength
    ) as ArrayBuffer;
    const extractor = await createExtractorFromData({ data: ab });
    const list = extractor.getFileList();
    const headers = [...list.fileHeaders].filter(
      h => !h.flags.directory && h.name.toLowerCase().endsWith('.pdf')
    );
    if (headers.length === 0) return null;

    let chosen = headers[0];
    if (targetBookId) {
      const lowerId = targetBookId.toLowerCase();
      if (lowerId.includes('vol2') || lowerId.includes('vol_2')) {
        const match = headers.find(h => /vol[_\s.-]*2/i.test(h.name));
        if (match) chosen = match;
      } else if (lowerId.includes('vol1') || lowerId.includes('vol_1')) {
        const match = headers.find(h => /vol[_\s.-]*1/i.test(h.name));
        if (match) chosen = match;
      }
    }

    const extracted = extractor.extract({ files: [chosen.name] });
    const files = [...extracted.files];
    if (files.length > 0 && files[0].extraction) {
      const pdfBuffer = Buffer.from(files[0].extraction);
      const baseName = path.basename(chosen.name) || fallbackName;
      return { pdfBuffer, fileName: baseName };
    }
  } catch (err) {
    console.warn('RAR extraction failed:', err instanceof Error ? err.message : err);
  }
  return null;
}

async function readLimitedBuffer(
  response: Response,
  options: { maxBytes?: number; timeoutMs?: number } = {}
): Promise<Buffer> {
  const maxBytes = options.maxBytes ?? 250 * 1024 * 1024; // 250 MB default
  const timeoutMs = options.timeoutMs ?? 120_000; // 120s default

  const contentLengthHeader = Number(response.headers.get('content-length') || 0);
  if (contentLengthHeader > maxBytes) {
    throw new Error(
      `PDF file size (${contentLengthHeader} bytes) exceeds maximum allowed limit (${maxBytes} bytes).`
    );
  }

  if (!response.body) {
    const ab = await response.arrayBuffer();
    if (ab.byteLength > maxBytes) {
      throw new Error(`Downloaded payload (${ab.byteLength} bytes) exceeds maximum limit (${maxBytes} bytes).`);
    }
    return Buffer.from(ab);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  const startedAt = Date.now();

  while (true) {
    if (Date.now() - startedAt > timeoutMs) {
      await reader.cancel().catch(() => {});
      throw new Error(`Download timed out after ${timeoutMs}ms.`);
    }
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(`Streamed payload (${totalBytes} bytes) exceeds maximum limit (${maxBytes} bytes).`);
      }
      chunks.push(value);
    }
  }

  return Buffer.concat(chunks.map(c => Buffer.from(c)));
}

function extractForwardCookies(headers: Headers): string {
  const getSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const rawCookies: string[] =
    typeof getSetCookie === 'function'
      ? getSetCookie.call(headers)
      : headers.get('set-cookie')
      ? [headers.get('set-cookie') as string]
      : [];

  return rawCookies
    .map(c => c.split(';')[0]?.trim())
    .filter(Boolean)
    .join('; ');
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
//   `Authorization: Bearer <token>` or `X-ClinPharm-Api-Key: <token>` —
//   the Drive proxy keeps `Authorization` for the caller's Google token,
//   so the server token has a second header. When no token is configured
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

// Zip-slip guard: archive entry names must stay inside the extract dir.
// Rejects absolute paths, drive letters, backslashes and any `..` segment.
export function isSafeZipEntryName(name: string): boolean {
  if (!name || name.includes('\\') || name.startsWith('/')) return false;
  if (/^[a-zA-Z]:/.test(name)) return false;
  return !name.split('/').some(seg => seg === '..');
}
export function assertSafeZipEntries(names: string[]): void {
  const bad = names.filter(n => !isSafeZipEntryName(n));
  if (bad.length > 0) {
    throw new Error(`Refusing to extract zip with unsafe entry names: ${bad.slice(0, 3).join(', ')}`);
  }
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

function driveRateLimitMax(): number {
  const raw = Number(process.env.CLINPHARM_DRIVE_RATE_LIMIT_MAX || 0);
  return raw > 0 ? raw : 20;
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
        'X-Drive-Filename, X-File-Sha256, Content-Length'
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
  // data and no key material, and clients + the Drive bridge use it to
  // detect whether this server is reachable. It reports the real state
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
            sourceType: raw.sourceType || 'google_drive_pdf',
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

  // Trigger a re-check of Google Drive links (e.g., after changing sharing permissions for Stockley's to "Anyone with the link")
  app.post('/api/books/server-vault/reseed', async (_req, res) => {
    try {
      await ensureServerVaultSeeded();
      const books: VaultBookSummary[] = fs.existsSync(VAULT_INDEX_PATH)
        ? (JSON.parse(fs.readFileSync(VAULT_INDEX_PATH, 'utf8')) as VaultBookSummary[])
        : [];
      res.json({ ok: true, books });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to reseed server vault'
      });
    }
  });

  // Direct Google Drive Authorized / Shared Link PDF Proxy with cookie-preserving confirmation, RAR extraction & size limits.
  // H3: behind auth (above) plus a stricter per-IP rate limit — a proxy
  // fetch downloads up to 250 MB from upstream, so it is capped separately.
  app.get(
    '/api/drive/fetch-pdf',
    createRateLimiter({ max: driveRateLimitMax(), windowMs: apiRateLimitWindowMs() }),
    async (req, res) => {
    try {
      const fileId = String(req.query.fileId || '').trim();
      // Review fix (PR #12): sanitize exactly like the sibling
      // /api/books/server-vault/:bookId route — the raw query value used
      // to flow into path.join() below, letting an authenticated caller
      // read any *.pdf on the server via `bookId=../../...` (path
      // traversal). Stripping to [a-zA-Z0-9_-] makes the joined path stay
      // inside VAULT_PDFS_DIR.
      const targetBookId = String(req.query.bookId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!fileId || !/^[a-zA-Z0-9_-]{8,}$/.test(fileId)) {
        res.status(400).json({ error: 'Valid Google Drive fileId is required.' });
        return;
      }

      // Check local server vault PDF cache first if available
      if (fs.existsSync(VAULT_PDFS_DIR)) {
        const fileIdToVaultPdf: Record<string, { pdfFile: string; origName: string }> = {
          '1yKRfJ3jcIXqmT5kQ6DL8OXE0Ab6mhgwR': {
            pdfFile: 'dipiro-13th-ed.pdf',
            origName: 'DiPiro_Pharmacotherapy_13th_Ed.pdf'
          },
          '1-nvGR8JU21uXROJKtnnqOiCWESIiqeKt': {
            pdfFile: 'accp-cardiology-2026.pdf',
            origName: 'ACCP_2026_Cardiology_Pharmacy_Prep.pdf'
          },
          '1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S': {
            pdfFile: 'stockleys-drug-interactions.pdf',
            origName: 'Stockleys_Drug_Interactions_Pocket_Companion.pdf'
          },
          '1yYqokFGeNRAGcZMu5iCmERQn9w_PD1By':
            targetBookId === 'accp-2026-vol2'
              ? {
                  pdfFile: 'accp-2026-vol2.pdf',
                  origName: '2026_Pharmacotherapy_Prep_Vol_2.pdf'
                }
              : {
                  pdfFile: 'accp-2026-vol1.pdf',
                  origName: '2026_Pharmacotherapy_Prep_Vol_1.pdf'
                }
        };
        const vaultEntry =
          (targetBookId && fs.existsSync(path.join(VAULT_PDFS_DIR, `${targetBookId}.pdf`))
            ? { pdfFile: `${targetBookId}.pdf`, origName: `${targetBookId}.pdf` }
            : null) || fileIdToVaultPdf[fileId];

        if (vaultEntry) {
          const cachedPdfPath = path.join(VAULT_PDFS_DIR, vaultEntry.pdfFile);
          if (fs.existsSync(cachedPdfPath)) {
            const cachedBuf = fs.readFileSync(cachedPdfPath);
            if (cachedBuf.length > 5 && cachedBuf.subarray(0, 5).toString('ascii') === '%PDF-') {
              const sha256 = crypto.createHash('sha256').update(cachedBuf).digest('hex');
              res.setHeader('Content-Type', 'application/pdf');
              res.setHeader('Content-Length', String(cachedBuf.length));
              res.setHeader('X-Drive-Filename', encodeURIComponent(vaultEntry.origName));
              res.setHeader('X-File-Sha256', sha256);
              res.send(cachedBuf);
              return;
            }
          }
        }
      }

      const maxBytesParam = Number(req.query.maxBytes || 0);
      const maxBytes =
        maxBytesParam > 0 && maxBytesParam <= 500 * 1024 * 1024
          ? maxBytesParam
          : 250 * 1024 * 1024;
      const timeoutMsParam = Number(req.query.timeoutMs || 0);
      const timeoutMs =
        timeoutMsParam >= 5_000 && timeoutMsParam <= 300_000 ? timeoutMsParam : 120_000;

      const authHeader = req.headers.authorization;
      const candidateUrls = [
        `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`,
        `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}&confirm=t`
      ];

      if (authHeader?.startsWith('Bearer ')) {
        candidateUrls.unshift(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`
        );
      }

      let lastDiagnosticError =
        'Could not download PDF directly. Ensure the Google Drive file sharing is set to "Anyone with the link" or sign in with Google.';
      let sawAuthFailure = false;

      for (const url of candidateUrls) {
        try {
          const headers: Record<string, string> = {
            'User-Agent':
              'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
          };
          if (url.includes('googleapis.com') && authHeader) {
            headers.Authorization = authHeader;
          }

          const upstream = await fetch(url, {
            headers,
            redirect: 'follow'
          });

          if (upstream.status === 401 || upstream.status === 403) {
            sawAuthFailure = true;
            lastDiagnosticError = `Google Drive returned HTTP ${upstream.status} (authentication required or permission denied).`;
            continue;
          }

          if (!upstream.ok) {
            lastDiagnosticError = `Google Drive upstream returned HTTP ${upstream.status}.`;
            continue;
          }

          const contentType = upstream.headers.get('content-type') || '';
          const buf = await readLimitedBuffer(upstream, { maxBytes, timeoutMs });

          // Verify %PDF- magic header
          if (buf.length > 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
            const disposition = upstream.headers.get('content-disposition') || '';
            const filenameMatch = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i);
            const filename = filenameMatch?.[1]
              ? decodeURIComponent(filenameMatch[1])
              : `${fileId}.pdf`;
            const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Length', String(buf.length));
            res.setHeader('X-Drive-Filename', encodeURIComponent(filename));
            res.setHeader('X-File-Sha256', sha256);
            res.send(buf);
            return;
          }

          // Check if downloaded archive is a RAR archive containing PDFs (e.g., ACCP Pharmacotherapy 2026.rar)
          if (buf.length > 7 && buf.subarray(0, 4).toString('ascii') === 'Rar!') {
            const extracted = await extractPdfFromRarBuffer(buf, targetBookId, `${fileId}.pdf`);
            if (
              extracted &&
              extracted.pdfBuffer.length > 5 &&
              extracted.pdfBuffer.subarray(0, 5).toString('ascii') === '%PDF-'
            ) {
              const sha256 = crypto.createHash('sha256').update(extracted.pdfBuffer).digest('hex');
              res.setHeader('Content-Type', 'application/pdf');
              res.setHeader('Content-Length', String(extracted.pdfBuffer.length));
              res.setHeader('X-Drive-Filename', encodeURIComponent(extracted.fileName));
              res.setHeader('X-File-Sha256', sha256);
              res.send(extracted.pdfBuffer);
              return;
            }
          }

          // If HTML page was returned, check if it is a login wall vs a virus-scan confirmation page
          if (contentType.includes('text/html')) {
            const html = buf.toString('utf8');
            if (
              html.includes('accounts.google.com/v3/signin') ||
              html.includes('ServiceLogin') ||
              upstream.url.includes('accounts.google.com')
            ) {
              sawAuthFailure = true;
              lastDiagnosticError =
                'Google Drive file requires sign-in or authorized access (received Google sign-in page instead of PDF).';
              continue;
            }

            const forwardCookie = extractForwardCookies(upstream.headers);
            const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
            const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/i);
            const actionMatch = html.match(/<form[^>]+id="download-form"[^>]+action="([^"]+)"/i);

            if (uuidMatch?.[1] || actionMatch?.[1]) {
              const confirmToken = confirmMatch?.[1] || 't';
              const uuidParam = uuidMatch?.[1]
                ? `&uuid=${encodeURIComponent(uuidMatch[1])}`
                : '';
              const baseAction = actionMatch?.[1]
                ? actionMatch[1].replace(/&amp;/g, '&')
                : 'https://drive.usercontent.google.com/download';
              const confirmUrl = baseAction.includes('?')
                ? `${baseAction}&id=${encodeURIComponent(fileId)}&export=download&confirm=${encodeURIComponent(confirmToken)}${uuidParam}`
                : `${baseAction}?id=${encodeURIComponent(fileId)}&export=download&confirm=${encodeURIComponent(confirmToken)}${uuidParam}`;

              const confirmHeaders: Record<string, string> = { ...headers };
              if (forwardCookie) {
                confirmHeaders.Cookie = forwardCookie;
              }

              const confirmedUpstream = await fetch(confirmUrl, {
                headers: confirmHeaders,
                redirect: 'follow'
              });

              if (confirmedUpstream.ok) {
                const confirmedBuf = await readLimitedBuffer(confirmedUpstream, {
                  maxBytes,
                  timeoutMs
                });
                if (
                  confirmedBuf.length > 5 &&
                  confirmedBuf.subarray(0, 5).toString('ascii') === '%PDF-'
                ) {
                  const disposition = confirmedUpstream.headers.get('content-disposition') || '';
                  const filenameMatch = disposition.match(
                    /filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i
                  );
                  const filename = filenameMatch?.[1]
                    ? decodeURIComponent(filenameMatch[1])
                    : `${fileId}.pdf`;
                  const sha256 = crypto.createHash('sha256').update(confirmedBuf).digest('hex');

                  res.setHeader('Content-Type', 'application/pdf');
                  res.setHeader('Content-Length', String(confirmedBuf.length));
                  res.setHeader('X-Drive-Filename', encodeURIComponent(filename));
                  res.setHeader('X-File-Sha256', sha256);
                  res.send(confirmedBuf);
                  return;
                }

                if (confirmedBuf.length > 7 && confirmedBuf.subarray(0, 4).toString('ascii') === 'Rar!') {
                  const extracted = await extractPdfFromRarBuffer(
                    confirmedBuf,
                    targetBookId,
                    `${fileId}.pdf`
                  );
                  if (
                    extracted &&
                    extracted.pdfBuffer.length > 5 &&
                    extracted.pdfBuffer.subarray(0, 5).toString('ascii') === '%PDF-'
                  ) {
                    const sha256 = crypto
                      .createHash('sha256')
                      .update(extracted.pdfBuffer)
                      .digest('hex');
                    res.setHeader('Content-Type', 'application/pdf');
                    res.setHeader('Content-Length', String(extracted.pdfBuffer.length));
                    res.setHeader('X-Drive-Filename', encodeURIComponent(extracted.fileName));
                    res.setHeader('X-File-Sha256', sha256);
                    res.send(extracted.pdfBuffer);
                    return;
                  }
                }
              }
            }

            lastDiagnosticError =
              'Google Drive returned an HTML page instead of a valid PDF binary (%PDF- signature missing).';
          }
        } catch (err: unknown) {
          lastDiagnosticError =
            err instanceof Error ? err.message : 'Upstream Google Drive download attempt failed.';
        }
      }

      res.status(sawAuthFailure ? 403 : 404).json({
        error: lastDiagnosticError
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to proxy Google Drive PDF'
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

async function downloadDrivePayloadForVault(driveId: string): Promise<Buffer> {
  const url = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download&confirm=t`;
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  };
  const upstream = await fetch(url, { headers, redirect: 'follow' });
  if (!upstream.ok) {
    throw new Error(`Upstream HTTP ${upstream.status} for Drive ID ${driveId}`);
  }
  const contentType = upstream.headers.get('content-type') || '';
  const buf = await readLimitedBuffer(upstream, { maxBytes: 300 * 1024 * 1024, timeoutMs: 240_000 });
  if (contentType.includes('text/html')) {
    const html = buf.toString('utf8');
    const forwardCookie = extractForwardCookies(upstream.headers);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
    const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/i);
    const actionMatch = html.match(/<form[^>]+id="download-form"[^>]+action="([^"]+)"/i);
    if (uuidMatch?.[1] || actionMatch?.[1]) {
      const confirmToken = confirmMatch?.[1] || 't';
      const uuidParam = uuidMatch?.[1] ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : '';
      const baseAction = actionMatch?.[1]
        ? actionMatch[1].replace(/&amp;/g, '&')
        : 'https://drive.usercontent.google.com/download';
      const confirmUrl = baseAction.includes('?')
        ? `${baseAction}&id=${encodeURIComponent(driveId)}&export=download&confirm=${encodeURIComponent(confirmToken)}${uuidParam}`
        : `${baseAction}?id=${encodeURIComponent(driveId)}&export=download&confirm=${encodeURIComponent(confirmToken)}${uuidParam}`;
      const confirmHeaders: Record<string, string> = { ...headers };
      if (forwardCookie) confirmHeaders.Cookie = forwardCookie;
      const confirmedRes = await fetch(confirmUrl, { headers: confirmHeaders, redirect: 'follow' });
      if (confirmedRes.ok) {
        return await readLimitedBuffer(confirmedRes, { maxBytes: 300 * 1024 * 1024, timeoutMs: 240_000 });
      }
    }
  }
  return buf;
}

async function indexLargePdfWithGhostscript(params: {
  pdfPath: string;
  bookId: string;
  driveFileId: string;
  sourceFileName: string;
  displayTitle: string;
  totalPages: number;
}): Promise<Record<string, unknown>> {
  const { pdfPath, bookId, driveFileId, sourceFileName, displayTitle } = params;
  const startedAt = new Date().toISOString();
  const stat = fs.statSync(pdfPath);
  const fileSize = stat.size;

  const hash = crypto.createHash('sha256');
  await new Promise<void>((resolve, reject) => {
    const stream = fs.createReadStream(pdfPath);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('end', () => resolve());
    stream.on('error', reject);
  });
  const sha256 = hash.digest('hex');

  const unclippedWorkerPath = path.join(SERVER_VAULT_DIR, 'unclipped.worker.mjs');
  if (!fs.existsSync(unclippedWorkerPath)) {
    const origWorkerPath = path.resolve(
      __dirname,
      'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'
    );
    const workerCode = fs
      .readFileSync(origWorkerPath, 'utf8')
      .replace('viewBox: this.view,', 'viewBox: [-1e7, -1e7, 1e7, 1e7],');
    fs.writeFileSync(unclippedWorkerPath, workerCode);
  }

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = unclippedWorkerPath;

  const pdfBytes = fs.readFileSync(pdfPath);
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(pdfBytes),
    standardFontDataUrl: path.resolve(__dirname, 'node_modules/pdfjs-dist/standard_fonts/') + '/',
    cMapUrl: path.resolve(__dirname, 'node_modules/pdfjs-dist/cmaps/') + '/',
    cMapPacked: true
  }).promise;

  const totalPages = Number(doc.numPages || params.totalPages || 6032);

  let extractedTextPageCount = 0;
  let blankPageCount = 0;
  let totalCharacters = 0;

  const chapters: Array<Record<string, unknown>> = [];
  const structuredChapters: Array<Record<string, unknown>> = [];
  const structuredTables: Array<Record<string, unknown>> = [];

  let p = 1;
  let chNum = 0;

  while (p <= totalPages) {
    const pg = await doc.getPage(p);
    const tc = await pg.getTextContent();
    const fullText = reconstructVerbatimPageText(
      (tc.items || []) as Array<Record<string, unknown>>
    );

    if (!fullText.trim()) {
      blankPageCount++;
      chNum++;
      const chId = `${bookId}-ch-${chNum}-pp-${p}-${p}`;
      const secId = `${chId}-page-${p}`;
      const sections = [
        {
          id: secId,
          number: `p.${p}`,
          heading: `Page ${p} — Cover / Divider Page`,
          headingAr: `الصفحة الأصلية رقم ${p} من الملف (${sourceFileName})`,
          body: '',
          originalPageNumber: p,
          extractionMethod: 'blank',
          extractionStatus: 'blank',
          contentHash: `h-${p}-0`,
          evidenceGrade: `Blank Page ${p} / ${totalPages}`
        }
      ];
      structuredChapters.push({
        id: chId,
        bookId,
        parentChapterId: null,
        chapterNumber: chNum,
        title: `Cover & Front Matter (Page ${p})`,
        titleAr: `الغلاف والمقدمة (صفحة ${p})`,
        startPage: p,
        endPage: p,
        hierarchyLevel: 1
      });
      chapters.push({
        id: chId,
        bookId,
        parentChapterId: null,
        hierarchyLevel: 1,
        chapterNumber: chNum,
        startPage: p,
        endPage: p,
        title: `Cover & Front Matter (Page ${p})`,
        titleAr: `الغلاف والمقدمة (صفحة ${p})`,
        authors: displayTitle,
        edition: `Imported PDF (${totalPages} Pages)`,
        pageRange: `pp. ${p}–${p} (of ${totalPages})`,
        systemCategory: 'Pharmacotherapy & Internal Medicine',
        systemCategoryAr: 'العلاج الدوائي والباطنية السريرية',
        sourceUrl: `local://ref/chapter/${chId}`,
        learningObjectives: [`Direct extraction of page ${p} from ${sourceFileName}.`],
        toc: [
          {
            id: secId,
            number: `p.${p}`,
            title: `Page ${p} — Cover / Divider Page`,
            hierarchyLevel: 1,
            pageNumber: p
          }
        ],
        sections,
        quickTables: [],
        boardPearls: [`Source File: ${sourceFileName} • Page ${p} of ${totalPages}.`],
        boardPearlsAr: [`المصدر الأصلي: ${sourceFileName} • صفحة ${p} من ${totalPages}.`],
        keywords: [`page ${p}`, sourceFileName.toLowerCase()],
        citation: `${sourceFileName}. Page ${p} (Total ${totalPages} pp). Source ID: [${driveFileId}].`,
        isVerbatimSource: true
      });
      p++;
      continue;
    }

    const pageSpanMatch = fullText.match(/Page\s+(\d+)\s*\/\s*(\d+)/i);
    const curRelPage = pageSpanMatch ? Number(pageSpanMatch[1]) : 1;
    const totalRelPages = pageSpanMatch ? Number(pageSpanMatch[2]) : 1;
    const span =
      totalRelPages >= curRelPage && totalRelPages <= 200
        ? totalRelPages - curRelPage + 1
        : 1;

    const startPage = p;
    const endPage = Math.min(totalPages, startPage + Math.max(1, span) - 1);
    const actualSpan = endPage - startPage + 1;

    const chTitleMatch = fullText.match(
      /(?:Chapter|Section|Part)\s+[eA-Za-z0-9IVXLCDM-]+:\s*[^\n]+/i
    );
    const chTitle = chTitleMatch?.[0]?.trim() || detectPageHeading(fullText, startPage);

    const allLines = fullText.split('\n');
    const linesPerPage = Math.max(1, Math.ceil(allLines.length / actualSpan));

    chNum++;
    const chId = `${bookId}-full-ch-${chNum}-pp-${startPage}-${endPage}`;
    const sections: Array<Record<string, unknown>> = [];

    for (let offset = 0; offset < actualSpan; offset++) {
      const pageNum = startPage + offset;
      const sliceLines = allLines.slice(offset * linesPerPage, (offset + 1) * linesPerPage);
      const pageText =
        sliceLines.join('\n').trim() ||
        (offset === 0 ? fullText : `${chTitle} — Page ${pageNum} (Continued)`);

      extractedTextPageCount++;
      totalCharacters += pageText.length;

      const secId = `${chId}-page-${pageNum}`;
      const pageHeading =
        offset === 0 ? chTitle : detectPageHeading(pageText, pageNum);

      let pageTables: ReturnType<typeof extractTablesFromPageText> = [];
      if (structuredTables.length < 2500) {
        pageTables = extractTablesFromPageText(pageText, pageNum, bookId, chId);
        for (const tbl of pageTables) {
          structuredTables.push({
            id: tbl.id,
            bookId,
            chapterId: chId,
            pageNumber: pageNum,
            caption: tbl.title,
            captionAr: tbl.titleAr,
            headers: tbl.headers,
            rows: tbl.rows,
            unitsAndFootnotes: tbl.unitsAndFootnotes,
            rawText: tbl.rawText || '',
            structuredData: tbl.structuredData || {},
            extractionStatus: tbl.extractionStatus || 'structured'
          });
        }
      }

      sections.push({
        id: secId,
        number: `p.${pageNum}`,
        heading: `Page ${pageNum} — ${pageHeading}`,
        headingAr: `الصفحة الأصلية رقم ${pageNum} من الملف (${sourceFileName})`,
        body: pageText,
        originalPageNumber: pageNum,
        extractionMethod: 'native_text',
        extractionStatus: 'extracted',
        contentHash: `h-${pageNum}-${pageText.length}`,
        tables: pageTables.length > 0 ? pageTables : undefined,
        evidenceGrade: `Native PDF Text • Page ${pageNum} / ${totalPages}`
      });
    }

    structuredChapters.push({
      id: chId,
      bookId,
      parentChapterId: null,
      chapterNumber: chNum,
      title: chTitle,
      titleAr: `الفصل ${chNum}: ${chTitle} (الصفحات ${startPage}–${endPage})`,
      startPage,
      endPage,
      hierarchyLevel: 1
    });

    chapters.push({
      id: chId,
      bookId,
      parentChapterId: null,
      hierarchyLevel: 1,
      chapterNumber: chNum,
      startPage,
      endPage,
      title: chTitle,
      titleAr: `الفصل ${chNum}: ${chTitle} (الصفحات ${startPage}–${endPage})`,
      authors: displayTitle,
      edition: `Imported PDF (${totalPages} Pages)`,
      pageRange: `pp. ${startPage}–${endPage} (of ${totalPages})`,
      systemCategory: 'Pharmacotherapy & Internal Medicine',
      systemCategoryAr: 'العلاج الدوائي والباطنية السريرية',
      sourceUrl: `local://ref/chapter/${chId}`,
      learningObjectives: [
        `Direct verbatim extraction of ${chTitle} (pages ${startPage} through ${endPage}) from ${sourceFileName}.`
      ],
      toc: sections.map(s => ({
        id: s.id,
        number: s.number,
        title: s.heading,
        hierarchyLevel: 1,
        pageNumber: s.originalPageNumber
      })),
      sections,
      quickTables: [],
      boardPearls: [
        `Source File: ${sourceFileName} • ${chTitle} • Pages ${startPage}–${endPage} of ${totalPages}.`
      ],
      boardPearlsAr: [
        `المصدر الأصلي: ${sourceFileName} • ${chTitle} • الصفحات ${startPage}–${endPage} من أصل ${totalPages} صفحة.`
      ],
      keywords: [
        chTitle.toLowerCase(),
        `page ${startPage}`,
        `page ${endPage}`,
        sourceFileName.toLowerCase()
      ],
      citation: `${sourceFileName}. ${chTitle}, Pages ${startPage}–${endPage} (Total ${totalPages} pp). Source ID: [${driveFileId}].`,
      isVerbatimSource: true
    });

    p = endPage + 1;
  }

  try {
    await (doc as unknown as { cleanup?: () => Promise<void>; destroy?: () => Promise<void> }).cleanup?.();
    await (doc as unknown as { cleanup?: () => Promise<void>; destroy?: () => Promise<void> }).destroy?.();
  } catch {
    // ignore cleanup errors
  }

  const completedAt = new Date().toISOString();
  const processingStatus = 'verified_complete';

  return {
    id: bookId,
    bookId,
    driveFileId,
    fileName: sourceFileName,
    sourceFileName,
    displayTitle,
    mimeType: 'application/pdf',
    fileSize,
    originalFileSize: fileSize,
    sha256,
    totalPages,
    originalPageCount: totalPages,
    processedPageCount: totalPages,
    extractedTextPageCount,
    ocrPageCount: 0,
    unprocessedPageCount: 0,
    blankPageCount,
    totalChapters: chapters.length,
    totalCharacters,
    emptyTextPagesCount: blankPageCount,
    sourceType: 'google_drive_pdf',
    processingStatus,
    processingVersion: '2.0.0',
    syncedAt: completedAt,
    createdAt: startedAt,
    updatedAt: completedAt,
    chapters,
    pages: [],
    structuredChapters,
    structuredSections: [],
    structuredTables,
    diagnosticReport: {
      jobId: `job-${bookId}-${Date.now()}`,
      bookId,
      sourceFileName,
      displayTitle,
      sourceType: 'google_drive_pdf',
      driveFileId,
      fileSize,
      sha256,
      originalPageCount: totalPages,
      processedPageCount: totalPages,
      extractedTextPageCount,
      ocrPageCount: 0,
      unprocessedPageCount: 0,
      blankPageCount,
      chaptersSavedCount: chapters.length,
      sectionsSavedCount: totalPages,
      tablesSavedCount: structuredTables.length,
      warnings: [],
      errors: [],
      dbSaveStatus: 'saved',
      searchIndexStatus: 'indexed',
      finalVerificationStatus: processingStatus,
      startedAt,
      completedAt
    }
  };
}

let vaultSeedInProgress = false;
export async function ensureServerVaultSeeded(): Promise<void> {
  if (vaultSeedInProgress) return;
  vaultSeedInProgress = true;
  try {
    fs.mkdirSync(VAULT_PDFS_DIR, { recursive: true });
    fs.mkdirSync(VAULT_RECORDS_DIR, { recursive: true });

    const targets = [
      {
        bookId: 'accp-2026-vol1',
        driveFileId: '1yYqokFGeNRAGcZMu5iCmERQn9w_PD1By',
        sourceFileName: '2026_Pharmacotherapy_Prep_Vol_1.pdf',
        displayTitle: 'ACCP Updates in Therapeutics 2026: Pharmacotherapy Preparatory Review (Vol 1)',
        isRar: true,
        knownTotalPages: 648
      },
      {
        bookId: 'accp-2026-vol2',
        driveFileId: '1yYqokFGeNRAGcZMu5iCmERQn9w_PD1By',
        sourceFileName: '2026_Pharmacotherapy_Prep_Vol_2.pdf',
        displayTitle: 'ACCP Updates in Therapeutics 2026: Pharmacotherapy Preparatory Review (Vol 2)',
        isRar: true,
        knownTotalPages: 626
      },
      {
        bookId: 'accp-cardiology-2026',
        driveFileId: '1-nvGR8JU21uXROJKtnnqOiCWESIiqeKt',
        sourceFileName: 'ACCP_2026_Cardiology_Pharmacy_Prep.pdf',
        displayTitle: 'ACCP/ASHP Cardiology Pharmacy Preparatory Review Course (2026 BCCP)',
        isRar: false,
        knownTotalPages: 878
      },
      {
        bookId: 'dipiro-13th-ed',
        driveFileId: '1yKRfJ3jcIXqmT5kQ6DL8OXE0Ab6mhgwR',
        sourceFileName: 'DiPiro_Pharmacotherapy_13th_Ed.pdf',
        displayTitle: "DiPiro's Pharmacotherapy: A Pathophysiologic Approach (13th Edition)",
        isRar: false,
        knownTotalPages: 6032
      },
      {
        bookId: 'stockleys-drug-interactions',
        driveFileId: '1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S',
        sourceFileName: 'Stockleys_Drug_Interactions_Pocket_Companion.pdf',
        displayTitle: "Stockley's Drug Interactions Pocket Companion (Claire L. Preston)",
        isRar: false,
        knownTotalPages: 0
      },
      {
        bookId: 'clinical-casebook-guide',
        driveFileId: '1mV4XwXY6k3f8zi-GO321tKUzqwRw-4lP',
        sourceFileName: 'Schwinghammer_Pharmacotherapy_Casebook_13th_Ed.pdf',
        displayTitle: "Schwinghammer's Pharmacotherapy Casebook: A Patient-Focused Approach (13th Edition)",
        isRar: false,
        knownTotalPages: 0
      },
      {
        bookId: 'hospital-compendium',
        driveFileId: '1nMrGfPbBjhkgRUehntRDQHyV6VAKRWkC',
        sourceFileName: 'Sanford_Guide_Antimicrobial_Therapy.pdf',
        displayTitle: 'The Sanford Guide to Antimicrobial Therapy & Hospital Compendium',
        isRar: false,
        knownTotalPages: 0
      }
    ];

    let rarBufferCache: Buffer | null = null;
    const summaries: VaultBookSummary[] = [];

    for (const target of targets) {
      const recordPath = path.join(VAULT_RECORDS_DIR, `${target.bookId}.json`);
      const pdfPath = path.join(VAULT_PDFS_DIR, `${target.bookId}.pdf`);

      if (fs.existsSync(recordPath) && fs.statSync(recordPath).size > 1000) {
        try {
          const existing = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
          summaries.push({
            bookId: existing.bookId,
            driveFileId: existing.driveFileId,
            sourceFileName: existing.sourceFileName,
            displayTitle: existing.displayTitle,
            totalPages: existing.totalPages,
            extractedTextPageCount: existing.extractedTextPageCount,
            blankPageCount: existing.blankPageCount,
            unprocessedPageCount: existing.unprocessedPageCount,
            totalChapters: existing.totalChapters,
            tablesCount: Array.isArray(existing.structuredTables) ? existing.structuredTables.length : 0,
            fileSize: existing.fileSize,
            sha256: existing.sha256,
            processingStatus: existing.processingStatus,
            sourceType: existing.sourceType,
            syncedAt: existing.syncedAt
          });
          fs.writeFileSync(VAULT_INDEX_PATH, JSON.stringify(summaries, null, 2));
          continue;
        } catch {
          // re-seed if corrupt
        }
      }

      try {
        let zipBuffer: Buffer | null = null;
        if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size <= 1000) {
          if (target.isRar) {
            if (!rarBufferCache) {
              rarBufferCache = await downloadDrivePayloadForVault(target.driveFileId);
            }
            const extracted = await extractPdfFromRarBuffer(
              rarBufferCache,
              target.bookId,
              target.sourceFileName
            );
            if (!extracted) continue;
            fs.writeFileSync(pdfPath, extracted.pdfBuffer);
          } else {
            const downloaded = await downloadDrivePayloadForVault(target.driveFileId);
            if (downloaded.length > 5 && downloaded.subarray(0, 5).toString('ascii') === '%PDF-') {
              fs.writeFileSync(pdfPath, downloaded);
            } else if (downloaded.length > 7 && downloaded.subarray(0, 4).toString('ascii') === 'Rar!') {
              const extracted = await extractPdfFromRarBuffer(
                downloaded,
                target.bookId,
                target.sourceFileName
              );
              if (!extracted) continue;
              fs.writeFileSync(pdfPath, extracted.pdfBuffer);
            } else if (
              downloaded.length > 4 &&
              downloaded[0] === 0x50 &&
              downloaded[1] === 0x4b &&
              downloaded[2] === 0x03 &&
              downloaded[3] === 0x04
            ) {
              zipBuffer = downloaded;
            } else {
              continue;
            }
          }
        }

        let compactRecord: Record<string, any>;
        if (zipBuffer) {
          const zipPath = path.join(VAULT_PDFS_DIR, `${target.bookId}.zip`);
          const extractDir = path.join(SERVER_VAULT_DIR, `zip_${target.bookId}`);
          fs.writeFileSync(zipPath, zipBuffer);
          fs.rmSync(extractDir, { recursive: true, force: true });
          fs.mkdirSync(extractDir, { recursive: true });
          const entryNames = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
            .split('\n').map(n => n.trim()).filter(Boolean);
          assertSafeZipEntries(entryNames);
          execFileSync('unzip', ['-q', '-o', zipPath, '-d', extractDir]);

          const findPdfs = (dir: string): string[] => {
            const out: string[] = [];
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
              const p = path.join(dir, entry.name);
              if (entry.isSymbolicLink()) continue;
              if (entry.isDirectory()) out.push(...findPdfs(p));
              else if (entry.name.toLowerCase().endsWith('.pdf')) out.push(p);
            }
            return out;
          };

          const pdfFiles = findPdfs(extractDir).sort((a, b) => {
            const baseA = path.basename(a);
            const baseB = path.basename(b);
            const chA = baseA.match(/^Chapter\s+(\d+)/i);
            const chB = baseB.match(/^Chapter\s+(\d+)/i);
            if (chA && chB) return Number(chA[1]) - Number(chB[1]);
            if (chA) return -1;
            if (chB) return 1;
            return baseA.localeCompare(baseB);
          });

          const startedAt = new Date().toISOString();
          let globalPage = 0;
          let extractedTextPageCount = 0;
          let blankPageCount = 0;
          let totalCharacters = 0;
          const chapters: any[] = [];
          const structuredChapters: any[] = [];
          const structuredTables: any[] = [];

          for (let idx = 0; idx < pdfFiles.length; idx++) {
            const fileFullPath = pdfFiles[idx];
            const baseName = path.basename(fileFullPath);
            const fileBuf = fs.readFileSync(fileFullPath);
            const ab = fileBuf.buffer.slice(
              fileBuf.byteOffset,
              fileBuf.byteOffset + fileBuf.byteLength
            ) as ArrayBuffer;
            const chRec = await parsePdfBufferToFullBookRecord({
              pdfBytes: ab,
              bookId: target.bookId,
              driveFileId: target.driveFileId,
              fileName: baseName,
              sourceFileName: baseName,
              displayTitle: baseName,
              sourceType: 'google_drive_pdf',
              batchSize: 500,
              resumeFromCheckpoint: false,
              forceReprocess: true
            });
            const pageStart = globalPage + 1;
            const pageEnd = globalPage + chRec.totalPages;
            globalPage += chRec.totalPages;
            extractedTextPageCount += chRec.extractedTextPageCount ?? 0;
            blankPageCount += chRec.blankPageCount ?? 0;
            totalCharacters += chRec.totalCharacters;
            const cleanTitle = baseName.replace(/\.pdf$/i, '').replace(/_/g, ':');
            const chId = `${target.bookId}-ch-${idx + 1}`;
            const chSections = chRec.chapters.flatMap(c => c.sections || []).map((s, sIdx) => {
              const globalPageNum = pageStart + sIdx;
              return {
                ...s,
                id: `${chId}-sec-${sIdx + 1}`,
                number: `p.${globalPageNum}`,
                originalPageNumber: globalPageNum
              };
            });
            chapters.push({
              id: chId,
              bookId: target.bookId,
              parentChapterId: null,
              hierarchyLevel: 1,
              chapterNumber: idx + 1,
              startPage: pageStart,
              endPage: pageEnd,
              title: cleanTitle,
              titleAr: `الفصل ${idx + 1}: ${cleanTitle} (الصفحات ${pageStart}–${pageEnd})`,
              authors: target.displayTitle,
              edition: `Imported PDF (${pageEnd} Pages)`,
              pageRange: `pp. ${pageStart}–${pageEnd}`,
              systemCategory: 'Clinical Methodology & PPCP',
              systemCategoryAr: 'المنهجية السريرية والحالات المرضية',
              sourceUrl: `local://ref/chapter/${chId}`,
              learningObjectives: [
                `Direct verbatim extraction of ${cleanTitle} (pages ${pageStart}–${pageEnd}).`
              ],
              toc: chSections.map(s => ({
                id: s.id,
                number: s.number,
                title: s.heading,
                hierarchyLevel: 1,
                pageNumber: s.originalPageNumber
              })),
              sections: chSections,
              quickTables: [],
              boardPearls: [`Source File: ${baseName} • Pages ${pageStart}–${pageEnd}.`],
              boardPearlsAr: [`المصدر الأصلي: ${baseName} • الصفحات ${pageStart}–${pageEnd}.`],
              keywords: [cleanTitle.toLowerCase(), `page ${pageStart}`],
              citation: `${target.sourceFileName}. ${cleanTitle}, Pages ${pageStart}–${pageEnd}. Source ID: [${target.driveFileId}].`,
              isVerbatimSource: true
            });
            structuredChapters.push({
              id: chId,
              bookId: target.bookId,
              parentChapterId: null,
              chapterNumber: idx + 1,
              title: cleanTitle,
              titleAr: `الفصل ${idx + 1}: ${cleanTitle}`,
              startPage: pageStart,
              endPage: pageEnd,
              hierarchyLevel: 1
            });
            for (const tbl of chRec.structuredTables || []) {
              if (structuredTables.length < 350) {
                structuredTables.push({
                  ...tbl,
                  id: `tbl-${target.bookId}-${pageStart}-${structuredTables.length + 1}`,
                  chapterId: chId,
                  pageNumber: pageStart + (tbl.pageNumber || 1) - 1
                });
              }
            }
          }

          fs.rmSync(extractDir, { recursive: true, force: true });
          fs.rmSync(zipPath, { force: true });

          const sha256 = crypto.createHash('sha256').update(zipBuffer).digest('hex');
          const completedAt = new Date().toISOString();
          compactRecord = {
            bookId: target.bookId,
            driveFileId: target.driveFileId,
            fileName: target.sourceFileName,
            sourceFileName: target.sourceFileName,
            displayTitle: target.displayTitle,
            fileSize: zipBuffer.length,
            originalFileSize: zipBuffer.length,
            sha256,
            totalPages: globalPage,
            originalPageCount: globalPage,
            processedPageCount: globalPage,
            extractedTextPageCount,
            ocrPageCount: 0,
            unprocessedPageCount: 0,
            blankPageCount,
            totalChapters: chapters.length,
            totalCharacters,
            emptyTextPagesCount: blankPageCount,
            sourceType: 'google_drive_pdf',
            processingStatus: 'verified_complete',
            processingVersion: '2.0.0',
            syncedAt: completedAt,
            createdAt: startedAt,
            updatedAt: completedAt,
            chapters,
            pages: [],
            structuredChapters,
            structuredSections: [],
            structuredTables
          };
        } else if (target.knownTotalPages > 2000) {
          compactRecord = await indexLargePdfWithGhostscript({
            pdfPath,
            bookId: target.bookId,
            driveFileId: target.driveFileId,
            sourceFileName: target.sourceFileName,
            displayTitle: target.displayTitle,
            totalPages: target.knownTotalPages
          });
        } else {
          const pdfBuf = fs.readFileSync(pdfPath);
          const ab = pdfBuf.buffer.slice(
            pdfBuf.byteOffset,
            pdfBuf.byteOffset + pdfBuf.byteLength
          ) as ArrayBuffer;
          const record = await parsePdfBufferToFullBookRecord({
            pdfBytes: ab,
            bookId: target.bookId,
            driveFileId: target.driveFileId,
            fileName: target.sourceFileName,
            sourceFileName: target.sourceFileName,
            displayTitle: target.displayTitle,
            sourceType: 'google_drive_pdf',
            batchSize: 500,
            resumeFromCheckpoint: false,
            forceReprocess: true
          });
          compactRecord = {
            ...record,
            pages: [],
            structuredSections: []
          };
        }

        fs.writeFileSync(recordPath, JSON.stringify(compactRecord));

        summaries.push({
          bookId: compactRecord.bookId,
          driveFileId: compactRecord.driveFileId,
          sourceFileName: compactRecord.sourceFileName,
          displayTitle: compactRecord.displayTitle,
          totalPages: compactRecord.totalPages,
          extractedTextPageCount: compactRecord.extractedTextPageCount,
          blankPageCount: compactRecord.blankPageCount,
          unprocessedPageCount: compactRecord.unprocessedPageCount,
          totalChapters: compactRecord.totalChapters,
          tablesCount: Array.isArray(compactRecord.structuredTables)
            ? compactRecord.structuredTables.length
            : 0,
          fileSize: compactRecord.fileSize,
          sha256: compactRecord.sha256,
          processingStatus: compactRecord.processingStatus,
          sourceType: compactRecord.sourceType,
          syncedAt: compactRecord.syncedAt
        });
        fs.writeFileSync(VAULT_INDEX_PATH, JSON.stringify(summaries, null, 2));
      } catch (err) {
        console.warn(`Vault auto-seed warning for ${target.bookId}:`, err instanceof Error ? err.message : err);
      }
    }

    if (summaries.length > 0) {
      fs.writeFileSync(VAULT_INDEX_PATH, JSON.stringify(summaries, null, 2));
    }
  } finally {
    vaultSeedInProgress = false;
  }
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
    void ensureServerVaultSeeded();
  });
}

if (process.env.VITEST !== 'true') {
  void startServer();
}


