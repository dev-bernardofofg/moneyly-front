import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(path.resolve(import.meta.dirname, 'globals.css'), 'utf8');

describe('reduced motion styles', () => {
  it('turns off the enter, exit and pulse animations of the ui wrappers', () => {
    const start = css.indexOf('@media (prefers-reduced-motion: reduce)');

    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf('\n}', start));
    expect(block).toContain("[class*='animate-in']");
    expect(block).toContain("[class*='animate-out']");
    expect(block).toContain("[class*='animate-pulse']");
    expect(block).toContain('animation: none');
  });
});
