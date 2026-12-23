import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface IManifestIcon {
  src: string;
  purpose?: string;
}

const manifest = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, '../../../../public/manifest.json'), 'utf8')
) as {
  id?: string;
  scope?: string;
  start_url: string;
  orientation?: string;
  icons: IManifestIcon[];
};

describe('manifest.json', () => {
  it('declares a stable id and scope', () => {
    expect(manifest.id).toBe('/');
    expect(manifest.scope).toBe('/');
  });

  it('does not lock the orientation', () => {
    expect(manifest.orientation).toBeUndefined();
  });

  it('never mixes maskable and any in one icon entry', () => {
    for (const icon of manifest.icons) expect(icon.purpose).not.toMatch(/\s/);
  });

  it('offers each icon file as any and as maskable', () => {
    const purposesBySrc = new Map<string, string[]>();
    for (const { src, purpose } of manifest.icons) {
      const purposes = purposesBySrc.get(src) || [];
      purposes.push(purpose || 'any');
      purposesBySrc.set(src, purposes);
    }

    for (const purposes of purposesBySrc.values()) {
      expect(purposes.sort()).toEqual(['any', 'maskable']);
    }
  });
});
