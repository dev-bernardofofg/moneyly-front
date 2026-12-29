import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const PANELS = [
  'app/(routes)/(private)/accounts/account-tile.tsx',
  'app/(routes)/(private)/accounts/card-tile.tsx',
  'app/(routes)/(private)/check-in/check-in-exceptions.tsx',
  'app/(routes)/(private)/check-in/check-in-timeline.tsx',
  'app/(routes)/(private)/dashboard/flow-cards.tsx',
  'app/(routes)/(private)/dashboard/setup-checklist.tsx',
  'app/(routes)/(private)/overtime/day-panel.tsx',
  'app/(routes)/(private)/overtime/month-columns-panel.tsx',
  'app/(routes)/(private)/overtime/overtime-gauge-panel.tsx',
  'app/(routes)/(private)/overtime/rhythm-panel.tsx',
  'app/(routes)/(private)/overtime/shift-calendar-panel.tsx',
  'app/(routes)/(private)/recurring-transactions/recurring-suggestions.tsx',
  'app/(routes)/(private)/transactions/card-unposted-line.tsx',
  'app/(routes)/(private)/profile/device-panel.tsx',
  'app/(routes)/(private)/profile/identity-panel.tsx',
  'app/(routes)/(private)/profile/session-panel.tsx',
  'app/(routes)/(private)/profile/shortcut-tile.tsx',
];

describe('loose panels', () => {
  it.each(PANELS)('%s paints its panel with glass', (file) => {
    const source = readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');

    expect(source).toMatch(/\bglass\b/);
    expect(source).not.toMatch(/border-border bg-card(?![/\w-])/);
  });
});
