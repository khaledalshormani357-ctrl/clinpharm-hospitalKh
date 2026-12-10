import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// H12 Android hardening: capacitor.config.json must not re-enable the
// cleartext / mixed-content / WebView-debugging surface that the manifest
// and network-security config forbid. webContentsDebuggingEnabled exposes
// localStorage (patient data) via chrome://inspect on any device with USB
// debugging; cleartext + mixed content defeat the HTTPS-only posture.
// Read the file from disk (not a JSON import) so the test checks the
// shipped config exactly as Capacitor reads it.
const configPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../capacitor.config.json',
);

const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
  android?: { allowMixedContent?: boolean; webContentsDebuggingEnabled?: boolean };
  server?: { cleartext?: boolean };
};

describe('capacitor.config.json (H12 Android hardening)', () => {
  it('forbids cleartext traffic (server.cleartext is false)', () => {
    expect(config.server?.cleartext).toBe(false);
  });

  it('forbids mixed content (android.allowMixedContent is false)', () => {
    expect(config.android?.allowMixedContent).toBe(false);
  });

  it('disables WebView debugging (android.webContentsDebuggingEnabled is false)', () => {
    expect(config.android?.webContentsDebuggingEnabled).toBe(false);
  });
});
