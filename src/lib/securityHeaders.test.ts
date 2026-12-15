import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'http';
import fs from 'fs';
import path from 'path';
import { createApp } from '../../server';
import {
  CONTENT_SECURITY_POLICY,
  META_CONTENT_SECURITY_POLICY,
  SECURITY_HEADERS
} from './securityHeaders';

describe('security headers policy', () => {
  it('locks down scripts, objects, base and framing', () => {
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self' 'wasm-unsafe-eval' https://apis.google.com");
    expect(CONTENT_SECURITY_POLICY).not.toContain("'unsafe-eval'");
    expect(CONTENT_SECURITY_POLICY).not.toContain('script-src *');
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(SECURITY_HEADERS['X-Frame-Options']).toBe('DENY');
    expect(SECURITY_HEADERS['X-Content-Type-Options']).toBe('nosniff');
  });

  it('keeps Firebase Auth, Drive, pdfjs worker and blob exports working', () => {
    // Firebase Auth handler iframe + Google accounts popup flow
    expect(CONTENT_SECURITY_POLICY).toContain(
      'frame-src https://gen-lang-client-0487905478.firebaseapp.com https://accounts.google.com'
    );
    // OAuth bridge / signInWithPopup need window.opener: never plain same-origin COOP
    expect(SECURITY_HEADERS['Cross-Origin-Opener-Policy']).toBe(
      'same-origin-allow-popups'
    );
    // pdfjs bundled worker + unpkg fallback; blob: exports/downloads
    expect(CONTENT_SECURITY_POLICY).toContain(
      "worker-src 'self' blob: https://unpkg.com"
    );
    expect(CONTENT_SECURITY_POLICY).toContain("img-src 'self' data: blob: https:");
    // self-hosted fonts only
    expect(CONTENT_SECURITY_POLICY).toContain("font-src 'self' data:");
    expect(CONTENT_SECURITY_POLICY).not.toContain('fonts.googleapis.com');
  });

  it('meta variant omits header-only frame-ancestors', () => {
    expect(META_CONTENT_SECURITY_POLICY).not.toContain('frame-ancestors');
    expect(META_CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
  });

  it('public/_headers stays in sync with the shared policy', () => {
    const headersFile = fs.readFileSync(
      path.resolve(__dirname, '../../public/_headers'),
      'utf8'
    );
    expect(headersFile).toContain(
      `Content-Security-Policy: ${CONTENT_SECURITY_POLICY}`
    );
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (name === 'Content-Security-Policy') continue;
      expect(headersFile).toContain(`${name}: ${value}`);
    }
  });
});

describe('security headers on HTTP responses', () => {
  let server: Server | undefined;
  let baseUrl = '';

  beforeAll(async () => {
    const app = await createApp({ serveDistOnly: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => server!.once('listening', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  });

  afterAll(async () => {
    await new Promise<void>(resolve => server?.close(() => resolve()));
  });

  it('sets CSP and hardening headers even on the public health probe', async () => {
    const res = await fetch(`${baseUrl}/api/copilot/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-security-policy')).toBe(
      CONTENT_SECURITY_POLICY
    );
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin'
    );
    expect(res.headers.get('permissions-policy')).toContain('camera=()');
    // HSTS must not be emitted over plain HTTP loopback
    expect(res.headers.get('strict-transport-security')).toBeNull();
  });

  it('sets headers on API 404 JSON too (no HTML fallthrough)', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    expect([401, 404, 503]).toContain(res.status);
    expect(res.headers.get('content-security-policy')).toBe(
      CONTENT_SECURITY_POLICY
    );
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
});
