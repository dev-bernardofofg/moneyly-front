import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const PANELS = [
  'app/(routes)/(private)/accounts/account-tile.tsx',
  'app/(routes)/(private)/accounts/card-tile.tsx',
  'app/(routes)/(private)/check-in/check-in-exceptions.tsx',
  'app/(routes)/(private)/check-in/check-in-open-bills.tsx',
  'app/(routes)/(private)/check-in/check-in-review.tsx',
  'app/(routes)/(private)/check-in/check-in-salary.tsx',
  'app/(routes)/(private)/check-in/check-in-savings.tsx',
  'app/(routes)/(private)/check-in/check-in-summary.tsx',
  'app/(routes)/(private)/dashboard/flow-cards.tsx',
  'app/(routes)/(private)/dashboard/setup-checklist.tsx',
  'app/(routes)/(private)/overtime/page.tsx',
  'app/(routes)/(private)/recurring-transactions/recurring-summary.tsx',
  'app/(routes)/(private)/transactions/card-unposted-line.tsx',
];

describe('loose panels', () => {
  it.each(PANELS)('%s paints its panel with glass', (file) => {
    const source = readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');

    expect(source).toMatch(/\bglass\b/);
    expect(source).not.toMatch(/border-border bg-card(?![/\w-])/);
  });
});
