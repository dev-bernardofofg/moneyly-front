import { cleanup, render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, it } from 'vitest';
import { Form } from '@/components/ui/form';
import type { IFieldErrorsHarnessProps } from '@/types/components-forms.type';
import { BaseDatePicker } from './base-date-picker';
import { BaseInput } from './base-input';
import { BaseSelect } from './base-select';
import { BaseShiftPicker } from './base-shift-picker';
import { BaseTextarea } from './base-textarea';

afterEach(cleanup);

const ERRORS = {
  amount: { type: 'required', message: 'Informe o valor' },
  kind: { type: 'required', message: 'Escolha o tipo' },
  date: { type: 'required', message: 'Informe a data' },
  note: { type: 'required', message: 'Escreva a observação' },
  shiftDate: { type: 'required', message: 'Informe o dia do turno' },
};

const Harness = ({ invalid }: IFieldErrorsHarnessProps) => {
  const form = useForm({
    defaultValues: {
      amount: '',
      kind: '',
      date: '2026-09-10',
      note: '',
      shiftDate: '',
      start: '',
      end: '',
    },
    errors: invalid ? ERRORS : undefined,
  });
  return (
    <Form {...form}>
      <form>
        <BaseInput control={form.control} name="amount" label="Valor" type="money" />
        <BaseSelect
          control={form.control}
          name="kind"
          label="Tipo"
          options={[{ label: 'Despesa', value: 'expense' }]}
        />
        <BaseDatePicker control={form.control} name="date" label="Data" />
        <BaseTextarea control={form.control} name="note" label="Observação" />
        <BaseShiftPicker
          control={form.control}
          dateName="shiftDate"
          startName="start"
          endName="end"
          label="Turno"
        />
      </form>
    </Form>
  );
};

describe('validation errors of the form fields', () => {
  it('announces each error as an alert', () => {
    render(<Harness invalid />);

    const messages = screen.getAllByRole('alert').map((alert) => alert.textContent);
    expect(messages).toEqual(
      expect.arrayContaining([
        'Informe o valor',
        'Escolha o tipo',
        'Informe a data',
        'Escreva a observação',
        'Informe o dia do turno',
      ])
    );
  });

  it('renders no alert while the fields are valid', () => {
    render(<Harness invalid={false} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['Valor', 'Informe o valor'],
    ['Tipo', 'Escolha o tipo'],
    ['Observação', 'Escreva a observação'],
  ])('describes the %s control by its error', (label, message) => {
    render(<Harness invalid />);

    expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
  });

  it('keeps the label as the name of the date picker and describes it by the error', () => {
    render(<Harness invalid />);

    const picker = screen.getByRole('button', { name: /^Data: / });
    expect(picker).toHaveAccessibleDescription('Informe a data');
  });

  it('keeps the labels of the fields that used to be replaced by the error', () => {
    render(<Harness invalid />);

    expect(screen.getByText('Data')).toBeInTheDocument();
    expect(screen.getByText('Observação')).toBeInTheDocument();
    expect(screen.getByText('Turno')).toBeInTheDocument();
  });

  it('describes the shift trigger by the error of any of its fields', () => {
    render(<Harness invalid />);

    const trigger = screen.getByRole('button', { name: /Dia, início e fim/ });
    expect(trigger).toHaveAccessibleDescription('Informe o dia do turno');
  });
});
