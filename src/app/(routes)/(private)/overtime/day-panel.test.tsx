import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IUpsertOvertimeFormProps } from '@/types/forms.type';
import type { IShiftDay } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DayPanel } from './day-panel';

vi.mock('@/forms/upsert-overtime.form', () => ({
  UpsertOvertimeForm: ({ overtimeRecord, defaultDate }: IUpsertOvertimeFormProps) => (
    <p>{`formulário ${overtimeRecord ? overtimeRecord.id : defaultDate}`}</p>
  ),
}));

afterEach(cleanup);

const record = (
  id: string,
  startTime: string,
  endTime: string,
  changes: Partial<OvertimeRecord> = {}
): OvertimeRecord => ({
  id,
  userId: 'user-1',
  companyId: 'farol',
  description: null,
  startTime,
  endTime,
  hoursWorked: '2.25',
  hourlyRateSnapshot: 3500,
  amount: 7875,
  month: 12,
  year: 2026,
  transactionId: null,
  createdAt: startTime,
  updatedAt: startTime,
  company: { id: 'farol', name: 'Estúdio Farol' },
  ...changes,
});

// 06:00 → 10:15 e 18:30 → 20:45 no fuso de São Paulo.
const morning = record('manha', '2026-12-29T09:00:00.000Z', '2026-12-29T13:15:00.000Z', {
  hoursWorked: '4.25',
  amount: 14875,
  description: 'Cobertura de equipe',
});
const evening = record('noite', '2026-12-29T21:30:00.000Z', '2026-12-29T23:45:00.000Z');
const otherDay = record('outro', '2026-12-28T12:00:00.000Z', '2026-12-28T14:15:00.000Z');

const companies: Company[] = [
  {
    id: 'farol',
    userId: 'user-1',
    name: 'Estúdio Farol',
    hourlyRate: 3500,
    isActive: true,
    createdAt: '2026-01-01T12:00:00.000Z',
    updatedAt: '2026-01-01T12:00:00.000Z',
  },
];

const shiftDay = (changes: Partial<IShiftDay> = {}): IShiftDay => ({
  day: '2026-12-29',
  dayNumber: 29,
  minutes: 390,
  count: 2,
  level: 3,
  isToday: true,
  isFuture: false,
  ...changes,
});

const renderPanel = (day = shiftDay(), records = [evening, morning, otherDay]) => {
  const onRemove = vi.fn();
  const onSeeList = vi.fn();
  const onHoldDay = vi.fn();
  const panel = (shown: OvertimeRecord[], swapKey: string, shownDay: IShiftDay) => (
    <DayPanel
      swapKey={swapKey}
      day={shownDay}
      records={shown}
      companies={companies}
      onRemove={onRemove}
      onSeeList={onSeeList}
      onHoldDay={onHoldDay}
    />
  );
  const view = render(panel(records, day.day, day));
  const rerender = (next: OvertimeRecord[], swapKey = day.day, shownDay = day) =>
    view.rerender(panel(next, swapKey, shownDay));
  return { onRemove, onSeeList, onHoldDay, rerender };
};

describe('DayPanel', () => {
  it('lists the shifts of the day in order, with the total and the list link', () => {
    const { onSeeList } = renderPanel();

    expect(screen.getByRole('heading', { name: 'Ter, 29 de dez' })).toBeInTheDocument();
    expect(screen.getByText(/^6h30 · R\$\s227,50$/)).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('06:00 → 10:15');
    expect(items[0]).toHaveTextContent('4h15 · Cobertura de equipe');
    expect(items[1]).toHaveTextContent('2h15 · Estúdio Farol');
    expect(items[1]).not.toHaveTextContent('R$');

    fireEvent.click(screen.getByRole('button', { name: 'Ver na lista' }));
    expect(onSeeList).toHaveBeenCalledTimes(1);
  });

  it('shows the amount of a single shift, in the foreground colour', () => {
    renderPanel(shiftDay({ count: 1, minutes: 135 }), [evening]);

    expect(screen.getByText(/^R\$\s78,75$/)).toHaveClass('text-foreground');
    expect(screen.queryByText(/2h15 · R\$/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver na lista' })).toBeInTheDocument();
  });

  it('names edit and remove with company and date', () => {
    const { onRemove } = renderPanel();

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar plantão de 29/12, 06:00, Estúdio Farol' })
    );
    expect(screen.getByRole('dialog', { name: 'Editar hora extra' })).toHaveTextContent(
      'formulário manha'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover plantão de 29/12, 18:30, Estúdio Farol' })
    );
    expect(screen.getByRole('dialog', { name: 'Remover hora extra' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onRemove).toHaveBeenCalledWith('noite');
  });

  it('moves focus to the day title when the removed shift leaves the list', () => {
    const { rerender } = renderPanel();
    const trash = screen.getByRole('button', {
      name: 'Remover plantão de 29/12, 18:30, Estúdio Farol',
    });

    fireEvent.click(trash);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    trash.focus();
    rerender([morning, otherDay]);

    expect(screen.getByRole('heading', { name: 'Ter, 29 de dez' })).toHaveFocus();
  });

  // Sai o último plantão do filtro: a chave da troca muda junto e o título antigo vai embora.
  it('focuses the new day title when the removal also swaps the content', async () => {
    const { rerender } = renderPanel(shiftDay({ count: 1 }), [evening, otherDay]);
    const trash = screen.getByRole('button', {
      name: 'Remover plantão de 29/12, 18:30, Estúdio Farol',
    });
    fireEvent.click(trash);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    trash.focus();
    const oldTitle = screen.getByRole('heading', { name: 'Ter, 29 de dez' });

    rerender([otherDay], 'todas');

    await waitFor(() => expect(oldTitle).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Ter, 29 de dez' })).toHaveFocus();
  });

  it('does not take focus when it already moved elsewhere', () => {
    const { rerender } = renderPanel();

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover plantão de 29/12, 18:30, Estúdio Farol' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    const link = screen.getByRole('button', { name: 'Ver na lista' });
    link.focus();
    rerender([morning, otherDay]);

    expect(link).toHaveFocus();
  });

  it('asks to hold the day before removing or editing', () => {
    const { onHoldDay } = renderPanel();

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar plantão de 29/12, 06:00, Estúdio Farol' })
    );
    expect(onHoldDay).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(onHoldDay).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover plantão de 29/12, 18:30, Estúdio Farol' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onHoldDay).toHaveBeenCalledTimes(2);
  });

  it('moves focus to the day title when the edited shift moves to another day', () => {
    const { rerender } = renderPanel();
    const edit = screen.getByRole('button', {
      name: 'Editar plantão de 29/12, 06:00, Estúdio Farol',
    });
    fireEvent.click(edit);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    edit.focus();

    const moved = { ...morning, startTime: otherDay.startTime, endTime: otherDay.endTime };
    rerender([evening, moved, otherDay]);

    expect(screen.getByRole('heading', { name: 'Ter, 29 de dez' })).toHaveFocus();
  });

  // Edição cancelada e outro dia escolhido: o plantão "sumiu" do painel, mas ninguém o mexeu.
  it('forgets the edited shift when the shown day changes', () => {
    const { rerender } = renderPanel();
    fireEvent.click(
      screen.getByRole('button', { name: 'Editar plantão de 29/12, 06:00, Estúdio Farol' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    (document.activeElement as HTMLElement).blur();

    const other = shiftDay({ day: '2026-12-28', dayNumber: 28, count: 1, isToday: false });
    rerender([evening, morning, otherDay], '2026-12-29', other);

    expect(document.body).toHaveFocus();
  });

  it('puts the list link beside the title of a single shift', () => {
    renderPanel(shiftDay({ count: 1, minutes: 135 }), [evening]);

    const title = screen.getByRole('heading', { name: 'Ter, 29 de dez' });
    expect(title.parentElement).toContainElement(
      screen.getByRole('button', { name: 'Ver na lista' })
    );
  });

  it('labels a removed company', () => {
    renderPanel(shiftDay({ count: 1 }), [
      record('velho', evening.startTime, evening.endTime, {
        companyId: 'mares',
        company: { id: 'mares', name: 'Oficina Marés' },
      }),
    ]);

    expect(screen.getByRole('listitem')).toHaveTextContent('2h15 · Oficina Marés (removida)');
    expect(
      screen.getByRole('button', {
        name: 'Editar plantão de 29/12, 18:30, Oficina Marés (removida)',
      })
    ).toBeInTheDocument();
  });

  it('asks to register on the chosen day', () => {
    renderPanel(shiftDay({ minutes: 0, count: 0, level: 0 }), [otherDay]);

    expect(screen.getByText('Sem plantão neste dia')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver na lista' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar neste dia' }));
    expect(screen.getByRole('dialog', { name: 'Nova hora extra' })).toHaveTextContent(
      'formulário 2026-12-29'
    );
  });

  it('has no register button on a future day', () => {
    renderPanel(
      shiftDay({ day: '2026-12-30', dayNumber: 30, count: 0, isToday: false, isFuture: true }),
      []
    );

    expect(screen.getByText('Dia ainda não chegou')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrar neste dia' })).not.toBeInTheDocument();
  });
});
