import type { RecurringTransaction } from '@/api/generated';
import type { UpsertTransactionRecurringFormValues } from '@/types/schemas.type';
import { describe, expect, it } from 'vitest';
import {
  buildSharedPayload,
  installmentsHint,
  recurringDescription,
} from './upsert-transaction-recurring.form.helpers';

const values = (
  overrides: Partial<UpsertTransactionRecurringFormValues>
): UpsertTransactionRecurringFormValues => ({
  type: 'expense',
  title: 'Aluguel',
  amount: '1.000,00',
  categoryId: 'category',
  accountId: '',
  frequency: 'monthly',
  dayOfWeek: '',
  dayOfMonth: '5',
  description: '',
  totalInstallments: '',
  startDate: '',
  ...overrides,
});

describe('recurringDescription', () => {
  it('sends an empty string when editing so the back clears the description', () => {
    expect(recurringDescription('', true)).toBe('');
    expect(recurringDescription(undefined, true)).toBe('');
  });

  it('keeps the typed description when editing', () => {
    expect(recurringDescription('Apartamento', true)).toBe('Apartamento');
  });

  it('omits an empty description when creating', () => {
    expect(recurringDescription('', false)).toBeUndefined();
  });
});

describe('buildSharedPayload', () => {
  it('clears the description on update', () => {
    expect(buildSharedPayload(values({ description: '' }), true).description).toBe('');
  });

  it('converts the amount to cents and the installments to a number', () => {
    const payload = buildSharedPayload(values({ totalInstallments: '12' }), false);

    expect(payload.amount).toBe(100000);
    expect(payload.totalInstallments).toBe(12);
  });
});

describe('installmentsHint', () => {
  it('does not promise an endless recurrence when editing one that has a limit', () => {
    const hint = installmentsHint({ totalInstallments: 12 } as RecurringTransaction);

    expect(hint).toContain('mantém o limite atual');
    expect(hint).not.toBe('Vazio = recorrência sem fim');
  });

  it('keeps the endless hint for a new recurrence', () => {
    expect(installmentsHint()).toBe('Vazio = recorrência sem fim');
  });
});
