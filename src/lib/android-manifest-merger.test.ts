import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Manifest-merger fix (APK build failure, runs 48379939882 / 48405723359 /
// 48411286003): the generated :capacitor-cordova-android-plugins library
// manifest declares android:usesCleartextTraffic="true" while the app
// manifest declares "false". Without tools:replace on the <application>
// element the merger fails (:app:processDebugMainManifest) and the Gradle
// build breaks. The script is the single source of truth — it overwrites
// android-config/AndroidManifest.xml on every run — so both the script
// template and the shipped template file are locked here.
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);

const template = readFileSync(
  path.join(repoRoot, 'android-config', 'AndroidManifest.xml'),
  'utf8',
);
const script = readFileSync(
  path.join(repoRoot, 'scripts', 'configure-android-permissions.mjs'),
  'utf8',
);

describe('AndroidManifest template (manifest-merger cleartext conflict)', () => {
  it('declares usesCleartextTraffic="false" on the application element', () => {
    expect(template).toContain('android:usesCleartextTraffic="false"');
  });

  it('declares tools:replace for usesCleartextTraffic so the app value wins the merge', () => {
    expect(template).toContain(
      'tools:replace="android:usesCleartextTraffic"',
    );
  });

  it('keeps the fix in the generator script, which overwrites the template on every run', () => {
    expect(script).toContain('android:usesCleartextTraffic="false"');
    expect(script).toContain(
      'tools:replace="android:usesCleartextTraffic"',
    );
  });
});
