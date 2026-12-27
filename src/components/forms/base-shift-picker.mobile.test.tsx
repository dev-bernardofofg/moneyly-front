import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaseShiftPicker } from '@/components/forms/base-shift-picker';
import type { IHarnessProps, Shift } from '@/types/components-forms.type';

vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => true }));

const Harness = ({ defaults }: IHarnessProps) => {
  const form = useForm<Shift>({ defaultValues: defaults });
  return <BaseShiftPicker control={form.control} dateName="date" startName="start" endName="end" />;
};

afterEach(cleanup);

describe('BaseShiftPicker on mobile', () => {
  it('describes the sheet to assistive technology', () => {
    render(<Harness defaults={{ date: '2026-09-10', start: '', end: '' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Dia, início e fim/ }));

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/turno/);
  });
});
