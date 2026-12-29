import type { IRecurringAmountFieldProps } from '@/types/routes-recurring-transactions.type';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecurringAmountField } from './recurring-amount-field';

const onSave = vi.fn();
const commit = vi.hoisted(() => ({ isHeld: false }));

// Segurado, o input continua na tela depois da tecla: o React não ouve blur de nó já solto.
vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return {
    ...actual,
    flushSync: (callback: () => void) => (commit.isHeld ? callback() : actual.flushSync(callback)),
  };
});

const renderField = (props: Partial<IRecurringAmountFieldProps> = {}) =>
  render(
    <>
      <RecurringAmountField
        title="Aluguel"
        amount={150000}
        type="expense"
        onSave={onSave}
        {...props}
      />
      <button type="button">outro</button>
    </>
  );

const trigger = () => screen.getByRole('button', { name: 'Editar valor de Aluguel' });
const input = () => screen.getByRole('textbox', { name: 'Valor de Aluguel' });
const open = () => {
  fireEvent.click(trigger());
  return input() as HTMLInputElement;
};
const pressThenBlur = (field: HTMLInputElement, key: string) => {
  commit.isHeld = true;
  act(() => {
    fireEvent.keyDown(field, { key });
    expect(field).toBeInTheDocument();
    fireEvent.blur(field);
  });
  commit.isHeld = false;
};

afterEach(() => {
  cleanup();
  onSave.mockClear();
  commit.isHeld = false;
});

describe('RecurringAmountField', () => {
  it('says the amount and the direction to whoever only hears the button', () => {
    renderField();

    expect(trigger()).toHaveAccessibleDescription(/Saída de\s?− R\$\s1\.500,00/);
  });

  it('opens a masked input with everything selected', () => {
    renderField();

    const field = open();

    expect(field).toHaveFocus();
    expect(field).toHaveValue('1.500,00');
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 8]);
    expect(field).toHaveAttribute('inputmode', 'numeric');
  });

  it('saves in cents on Enter and gives the focus back to the button', () => {
    renderField();

    const field = open();
    fireEvent.change(field, { target: { value: '180000' } });
    expect(field).toHaveValue('1.800,00');
    const wasNotPrevented = fireEvent.keyDown(field, { key: 'Enter' });

    // Sem o preventDefault o Enter "clica" o botão que ganhou o foco e reabre o campo.
    expect(wasNotPrevented).toBe(false);
    expect(onSave).toHaveBeenCalledExactlyOnceWith(180000);
    expect(trigger()).toHaveFocus();
  });

  it('saves only once when a blur follows Enter', () => {
    renderField();

    const field = open();
    fireEvent.change(field, { target: { value: '1800,00' } });
    pressThenBlur(field, 'Enter');

    expect(onSave).toHaveBeenCalledExactlyOnceWith(180000);
  });

  it('saves nothing when a blur follows Escape', () => {
    renderField();

    const field = open();
    fireEvent.change(field, { target: { value: '1800,00' } });
    pressThenBlur(field, 'Escape');

    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves when the person leaves, without pulling the focus back', () => {
    renderField();

    fireEvent.change(open(), { target: { value: '1800,00' } });
    const other = screen.getByRole('button', { name: 'outro' });
    act(() => other.focus());

    expect(onSave).toHaveBeenCalledExactlyOnceWith(180000);
    expect(other).toHaveFocus();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('gives up on Escape', () => {
    renderField();

    const field = open();
    fireEvent.change(field, { target: { value: '1800,00' } });
    fireEvent.keyDown(field, { key: 'Escape' });

    expect(onSave).not.toHaveBeenCalled();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent('1.500,00');
  });

  it.each(['', '0', '000', 'abc', '1.500,00'])(
    'saves nothing and keeps the old amount for %j',
    (value) => {
      renderField();

      const field = open();
      fireEvent.change(field, { target: { value } });
      fireEvent.keyDown(field, { key: 'Enter' });

      expect(onSave).not.toHaveBeenCalled();
      expect(trigger()).toHaveTextContent('1.500,00');
    }
  );

  it('shows it is busy and does not open while saving, without dropping the focus', () => {
    renderField({ isSaving: true });

    expect(trigger()).toHaveAttribute('aria-busy', 'true');
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    expect(trigger()).not.toBeDisabled();
    expect(trigger()).toHaveAccessibleDescription(/salvando/);

    fireEvent.click(trigger());

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('is only text when disabled', () => {
    renderField({ disabled: true });

    expect(screen.queryByRole('button', { name: /Editar valor/ })).not.toBeInTheDocument();
    expect(screen.getByText(/1\.500,00/)).toBeInTheDocument();
  });
});
