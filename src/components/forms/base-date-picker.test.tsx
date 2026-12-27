import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseShiftPicker } from '@/components/forms/base-shift-picker';
import type { Shift } from '@/types/components-forms.type';

const DateHarness = () => {
  const form = useForm<Shift>({ defaultValues: { date: '', start: '', end: '' } });
  return (
    <FormProvider {...form}>
      <BaseDatePicker control={form.control} name="date" label="Data" disableFutureDates />
    </FormProvider>
  );
};

const ShiftHarness = () => {
  const form = useForm<Shift>({ defaultValues: { date: '', start: '', end: '' } });
  return <BaseShiftPicker control={form.control} dateName="date" startName="start" endName="end" />;
};

const day = (name: RegExp) => screen.getByRole('button', { name });

// 22h de 31/12 em São Paulo, já 01/01 em UTC. Só reprova relógio do aparelho com TZ=UTC (CI).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2027-01-01T01:00:00.000Z');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('today in São Paulo', () => {
  it('opens the date picker on the São Paulo month and blocks its tomorrow', () => {
    render(<DateHarness />);
    fireEvent.click(screen.getByRole('button', { name: /Data|Selecione uma data/ }));

    expect(screen.getByText('dezembro')).toBeInTheDocument();
    expect(day(/31 de dezembro de 2026/)).toBeEnabled();
    expect(day(/, 1º? de janeiro de 2027/)).toBeDisabled();
  });

  it('blocks tomorrow on the shift picker', () => {
    render(<ShiftHarness />);
    fireEvent.click(screen.getByRole('button', { name: /Dia, início e fim/ }));

    expect(day(/31 de dezembro de 2026/)).toBeEnabled();
    expect(day(/, 1º? de janeiro de 2027/)).toBeDisabled();
  });
});
