import type { IOvertimeTableProps } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OvertimeEmptyMonth } from './overtime-empty-month';
import { COMPANIES, shiftRecord } from './overtime.fixtures';
import { OvertimeTable } from './overtime.table';

vi.mock('@/forms/upsert-overtime.form', () => ({ UpsertOvertimeForm: () => null }));

afterEach(cleanup);

const records = [
  shiftRecord({ day: '2026-12-12', hours: 2, companyId: 'mares' }),
  shiftRecord({ day: '2026-12-10', hours: 4 }),
];

const renderTable = (changes: Partial<IOvertimeTableProps> = {}) =>
  render(
    <OvertimeTable
      records={records}
      totals={{ hours: 6, amount: 21000 }}
      totalLabel="Total do mês"
      companies={COMPANIES}
      pickedDay={null}
      emptyState={<button type="button">Registrar hora extra</button>}
      onRemove={vi.fn()}
      onRowRemoved={vi.fn()}
      tableOptions={{ pagination: { page: 1, limit: 10, total: records.length, totalPages: 1 } }}
      {...changes}
    />
  );

const rows = () => within(screen.getByRole('table')).getAllByRole('row');

describe('OvertimeTable', () => {
  it('marks the rows of the picked day', () => {
    renderTable({ pickedDay: '2026-12-10' });

    const [, other, picked] = rows();
    expect(within(picked).getByText('dia escolhido')).toHaveClass('sr-only');
    expect(picked.querySelector('[data-picked]')).not.toBeNull();
    expect(other.querySelector('[data-picked]')).toBeNull();
    // A lista de cartões do celular marca o mesmo dia.
    expect(screen.getAllByText('dia escolhido')).toHaveLength(2);
  });

  it('marks nothing without a picked day', () => {
    renderTable();

    expect(screen.queryByText('dia escolhido')).not.toBeInTheDocument();
  });

  it('labels the footer with the company', () => {
    renderTable({ totalLabel: 'Total do mês · Oficina Marés (removida)' });

    const footer = rows().at(-1)!;
    expect(footer).toHaveTextContent('Total do mês · Oficina Marés (removida)');
    expect(footer).toHaveTextContent('6h');
    expect(footer).toHaveTextContent('210,00');
  });

  it('shows the short hours on the phone total', () => {
    renderTable({ totals: { hours: 49.5, amount: 173250 } });

    const phoneTotal = screen
      .getAllByText('Total do mês')
      .find((node) => !node.closest('table'))!.parentElement;
    expect(phoneTotal).toHaveTextContent('49h30');
    expect(rows().at(-1)).toHaveTextContent('49h 30min');
  });

  // Dentro do painel da tabela (md) o vazio é recuado; sem painel, ele mesmo é o vidro.
  it('insets the empty month inside the table panel only', () => {
    renderTable({
      records: [],
      emptyState: <OvertimeEmptyMonth monthYear={{ month: 11, year: 2026 }} />,
      tableOptions: { pagination: { page: 1, limit: 10, total: 0 } },
    });

    const empty = screen.getByRole('heading', { name: 'Nenhuma hora extra em novembro' });
    expect(empty.parentElement).toHaveClass('max-md:glass', 'max-md:m-0', 'md:m-4');
    expect(empty.parentElement).not.toHaveClass('glass', 'm-0');
  });

  it('says which company was removed and names the row actions', () => {
    renderTable();

    const table = within(screen.getByRole('table'));
    expect(table.getByText('Oficina Marés (removida)')).toBeInTheDocument();
    expect(
      table.getByRole('button', { name: 'Editar plantão de 10/12, 09:00, Estúdio Farol' })
    ).toBeInTheDocument();
    expect(
      table.getByRole('button', {
        name: 'Remover plantão de 12/12, 09:00, Oficina Marés (removida)',
      })
    ).toBeInTheDocument();
  });

  it('hands the focus over when the removed row leaves the list', () => {
    const onRowRemoved = vi.fn();
    const table = (shown: typeof records) => (
      <OvertimeTable
        records={shown}
        totals={{ hours: 6, amount: 21000 }}
        totalLabel="Total do mês"
        companies={COMPANIES}
        pickedDay={null}
        emptyState={null}
        onRemove={vi.fn()}
        onRowRemoved={onRowRemoved}
        tableOptions={{ pagination: { page: 1, limit: 10, total: 2, totalPages: 1 } }}
      />
    );
    const { rerender } = render(table(records));
    const trash = within(screen.getByRole('table')).getByRole('button', {
      name: 'Remover plantão de 10/12, 09:00, Estúdio Farol',
    });
    fireEvent.click(trash);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    rerender(table([...records]));
    expect(onRowRemoved).not.toHaveBeenCalled();

    trash.focus();
    rerender(table([records[0]]));

    expect(onRowRemoved).toHaveBeenCalledTimes(1);
  });

  it('offers to register on an empty month', () => {
    renderTable({ records: [], tableOptions: { pagination: { page: 1, limit: 10, total: 0 } } });

    expect(screen.getByRole('button', { name: 'Registrar hora extra' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('Total do mês')).not.toBeInTheDocument();
  });
});
