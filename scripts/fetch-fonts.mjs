// Self-hosted design fonts (merged B+C), fetched at build time from
// Google Fonts' pinned gstatic URLs and verified by SHA-256, so the
// binary woff2 files do not need to live in the repository. The built
// app serves them from /fonts/ and makes no runtime font requests.
// All four families are open-licensed (OFL): Noto Naskh Arabic,
// Noto Sans Arabic, Readex Pro, Source Serif 4.
//
// Robustness (split from PR #14, 2026-12-12): each download has a
// per-attempt timeout and retries with backoff, so a transient network
// failure does not kill the whole build/APK on the first attempt. A
// cached file whose SHA-256 already matches is never re-downloaded,
// and a hash mismatch is still refused outright (no retry — wrong
// bytes will not become right bytes).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const FONTS = [
  {
    file: 'noto-naskh-arabic-arabic.woff2',
    url: 'https://fonts.gstatic.com/s/notonaskharabic/v44/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2DHV20Lg.woff2',
    sha256: '2a10d33e1f7129ab2b6ec76666e82ac5b509fbcfa7b4a3a1289bff42d2d64cd7',
  },
  {
    file: 'noto-sans-arabic-arabic.woff2',
    url: 'https://fonts.gstatic.com/s/notosansarabic/v33/nwpCtLGrOAZMl5nJ_wfgRg3DrWFZWsnVBJ_sS6tlqHHFlj4wv4r4xA.woff2',
    sha256: 'ce85091f020920b65762b387b194ef59457ea5b25b760f2dcc35240a94bb8669',
  },
  {
    file: 'readex-pro-latin.woff2',
    url: 'https://fonts.gstatic.com/s/readexpro/v27/SLXYc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2IwwZEw.woff2',
    sha256: '7074eeb987a25349069ed5c784e204904b928f4c878e9c3c88d636c01081ae52',
  },
  {
    file: 'source-serif-4-latin.woff2',
    url: 'https://fonts.gstatic.com/s/sourceserif4/v15/vEFF2_tTDB4M7-auWDN0ahZJW3IX2ih5nk3AucvUHf6kDXr4.woff2',
    sha256: '382475f38242c52d42a3e5ff8dc69b5d73f10d0d21e4550b5fe232984688779a',
  },
];

const MAX_ATTEMPTS = 4;
const ATTEMPT_TIMEOUT_MS = 30_000;
const BACKOFF_BASE_MS = 1_000;

const fontsDir = path.resolve(process.cwd(), 'public', 'fonts');
fs.mkdirSync(fontsDir, { recursive: true });

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function downloadVerified(font) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const res = await fetch(font.url, { signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${font.url}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const digest = sha256(buf);
      if (digest !== font.sha256) {
        // Wrong bytes will not become right bytes on retry — refuse.
        throw new Error(
          `SHA-256 mismatch for ${font.file}: expected ${font.sha256}, got ${digest}. Refusing to write.`,
        );
      }
      return buf;
    } catch (error) {
      if (String(error?.message || error).includes('SHA-256 mismatch')) throw error;
      lastError = error;
      if (attempt < MAX_ATTEMPTS) {
        const delay = BACKOFF_BASE_MS * 2 ** (attempt - 1);
        console.warn(
          `[fetch-fonts] Attempt ${attempt}/${MAX_ATTEMPTS} failed for ${font.file} (${error?.message || error}); retrying in ${delay}ms…`,
        );
        await sleep(delay);
      }
    }
  }
  throw new Error(
    `[fetch-fonts] Download failed for ${font.file} after ${MAX_ATTEMPTS} attempts: ${lastError?.message || lastError}`,
  );
}

for (const font of FONTS) {
  const target = path.join(fontsDir, font.file);
  if (fs.existsSync(target) && sha256(fs.readFileSync(target)) === font.sha256) {
    console.log(`[fetch-fonts] OK (cached): public/fonts/${font.file}`);
    continue;
  }
  const buf = await downloadVerified(font);
  fs.writeFileSync(target, buf);
  console.log(`[fetch-fonts] Downloaded + verified: public/fonts/${font.file} (${buf.length} bytes)`);
}
