import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const SW_SOURCE = readFileSync(path.join(ROOT, 'public/firebase-messaging-sw.js'), 'utf8');
const IMPORTED_SCRIPTS = [...SW_SOURCE.matchAll(/importScripts\('([^']+)'\)/g)].map(
  (match) => match[1]!
);

describe('firebase-messaging-sw.js', () => {
  it('imports the SDK from the same origin, never from a CDN', () => {
    expect(IMPORTED_SCRIPTS.length).toBeGreaterThan(0);
    for (const script of IMPORTED_SCRIPTS) expect(script).toMatch(/^\/firebase-sdk\//);
  });

  it('finds every imported script in what the copy script produces from node_modules', () => {
    const outDir = mkdtempSync(path.join(tmpdir(), 'firebase-sdk-'));

    execFileSync('node', [path.join(ROOT, 'scripts/copy-firebase-sw-sdk.js'), outDir]);

    for (const script of IMPORTED_SCRIPTS) {
      expect(existsSync(path.join(outDir, path.basename(script)))).toBe(true);
    }
  });

  it('copies the SDK version installed for the app', () => {
    const outDir = mkdtempSync(path.join(tmpdir(), 'firebase-sdk-'));
    const installed = JSON.parse(
      readFileSync(path.join(ROOT, 'node_modules/firebase/package.json'), 'utf8')
    ).version as string;

    execFileSync('node', [path.join(ROOT, 'scripts/copy-firebase-sw-sdk.js'), outDir]);

    expect(readFileSync(path.join(outDir, 'firebase-app-compat.js'), 'utf8')).toContain(installed);
  });
});
