import type { ICheckInFile, ICheckInTimelineRow } from '@/types/routes-check-in.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { importItem, importPreview, readFile, timelineRow } from './check-in.fixtures';
import { CheckInTimeline } from './check-in-timeline';

afterEach(cleanup);

const OPTIONS = [
  { value: 'bank-a', label: 'Banco A' },
  { value: 'bank-b', label: 'Banco B' },
];

const TICKS = [
  { day: '2026-11-15', label: '15 nov', left: 48 },
  { day: '2026-12-01', label: '1 dez', left: 84 },
];

const renderTimeline = (rows: ICheckInTimelineRow[], busy = false) => {
  const onChooseAccount = vi.fn();
  const onRemove = vi.fn();
  const view = render(
    <CheckInTimeline
      rows={rows}
      ticks={TICKS}
      title="Falta 1 conta"
      busy={busy}
      accountOptionsFor={() => OPTIONS}
      onChooseAccount={onChooseAccount}
      onRemove={onRemove}
      onFocusLost={vi.fn()}
    />
  );
  return { ...view, onChooseAccount, onRemove };
};

const line = (name = 'Banco A') => within(screen.getByRole('listitem', { name: `Conta ${name}` }));

// O Radix abre o menu no pointerdown, que o fireEvent.click não dispara: Enter abre igual.
const openMenu = (name: string) =>
  fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' });

const read = (name: string, changes: Partial<ICheckInFile> = {}) =>
  readFile(name, importPreview([importItem({ externalId: name })]), changes);

describe('CheckInTimeline', () => {
  it('shows the title, the axis and what comes with the card', () => {
    render(
      <CheckInTimeline
        rows={[timelineRow()]}
        ticks={TICKS}
        title="Tudo em dia"
        action={<button type="button">+ Outro arquivo</button>}
        busy={false}
        accountOptionsFor={() => OPTIONS}
        onChooseAccount={vi.fn()}
        onRemove={vi.fn()}
        onFocusLost={vi.fn()}
      >
        <p>Bandeja</p>
      </CheckInTimeline>
    );

    expect(screen.getByRole('heading', { name: 'Tudo em dia' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Outro arquivo' })).toBeInTheDocument();
    expect(screen.getByText('15 nov')).toBeInTheDocument();
    expect(screen.getByText('hoje')).toBeInTheDocument();
    expect(screen.getByText('Bandeja')).toBeInTheDocument();
  });

  it('reads the situation and the last statement as text, with a link to the accounts', () => {
    const gap = { kind: 'days' as const, span: null, label: 'faltam 7 dias' };
    renderTimeline([timelineRow({ gap })]);

    expect(line().getByText('faltam 7 dias, último extrato até 30/11')).toHaveClass('sr-only');
    expect(line().getByRole('link', { name: 'Banco A' })).toHaveAttribute('href', '/accounts');
    expect(line().queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the bar out of the accessibility tree, with the amount of each day', () => {
    const { container } = renderTimeline([
      timelineRow({
        filled: [{ left: 80, width: 15 }],
        missing: [{ left: 95, width: 5 }],
        columns: [{ day: '2026-12-04', amount: 2500, height: 60, left: 90, width: 2 }],
      }),
    ]);

    const column = screen.getByTitle(/^04\/12: R\$\s25,00$/);
    expect(column.closest('[aria-hidden]')).not.toBeNull();
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(1);
    expect(container.querySelectorAll('.bg-hatch')).toHaveLength(1);
  });

  it('shows the file, what came in and what went out', () => {
    const preview = importPreview([
      importItem({ externalId: '1', amount: 3500 }),
      importItem({ externalId: '2', type: 'income', amount: 90000 }),
    ]);
    renderTimeline([timelineRow({ files: [readFile('a.ofx', preview)] })]);

    expect(line().getByText('a.ofx')).toBeInTheDocument();
    expect(line().getByText('2 lançamentos')).toBeInTheDocument();
    expect(line().getByText(/^\+ R\$\s900,00$/)).toHaveClass('text-income-strong');
    expect(line().getByText(/^− R\$\s35,00$/)).toBeInTheDocument();
  });

  it('announces the error of a file that was not saved', () => {
    const file = read('a.ofx', { status: 'confirmFailed', error: 'Sem resposta do servidor.' });
    renderTimeline([timelineRow({ files: [file] })]);

    expect(line().getByText('Não foi salvo')).toBeInTheDocument();
    expect(line().getByRole('alert')).toHaveTextContent('Sem resposta do servidor.');
  });

  it('announces a bill that does not add up', () => {
    const bill = { dueDate: '2026-12-07T15:00:00.000Z', total: 10000 };
    const file = readFile('a.pdf', importPreview([importItem()], { bill }));
    renderTimeline([timelineRow({ files: [file] })]);

    expect(line().getByRole('alert')).toHaveTextContent(/^Faltam R\$\s75,00/);
  });
});

describe('CheckInFileMenu', () => {
  it('moves the file to another account and warns that it is read again', () => {
    const file = read('a.ofx');
    const { onChooseAccount } = renderTimeline([timelineRow({ files: [file] })]);

    openMenu('Opções de a.ofx');
    expect(screen.queryByRole('menuitem', { name: 'Mover para Banco A' })).not.toBeInTheDocument();
    expect(
      screen.getByText('Ao mover, o arquivo é lido de novo e as categorias voltam ao sugerido.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/Todas as linhas contam/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para Banco B' }));

    expect(onChooseAccount).toHaveBeenCalledExactlyOnceWith(file, 'bank-b');
  });

  it('explains that every row counts in the bill', () => {
    const bill = { dueDate: '2026-12-07T15:00:00.000Z', total: 2500 };
    renderTimeline([
      timelineRow({ files: [readFile('a.pdf', importPreview([importItem()], { bill }))] }),
    ]);

    openMenu('Opções de a.pdf');

    expect(
      screen.getByText('Todas as linhas contam nesta fatura, inclusive parcelas antigas.')
    ).toBeInTheDocument();
  });

  it('offers no menu once the file is saved', () => {
    renderTimeline([timelineRow({ files: [read('a.ofx', { status: 'done' })] })]);

    expect(line().getByText('✓ salvo')).toBeInTheDocument();
    expect(line().queryByRole('button')).not.toBeInTheDocument();
  });

  it('only removes a file that failed to save', () => {
    const { onRemove } = renderTimeline([
      timelineRow({ files: [read('a.ofx', { status: 'confirmFailed', error: 'Falhou.' })] }),
    ]);

    openMenu('Opções de a.ofx');
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
    expect(screen.queryByText(/Ao mover/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remover arquivo' }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith('a.ofx');
  });

  it('lists each file of an account that has two', () => {
    const { onRemove } = renderTimeline([timelineRow({ files: [read('a.ofx'), read('b.ofx')] })]);

    expect(line().getByText('2 arquivos')).toBeInTheDocument();
    openMenu('Opções de 2 arquivos');
    const second = within(screen.getByRole('group', { name: 'b.ofx' }));
    fireEvent.click(second.getByRole('menuitem', { name: 'Remover arquivo' }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith('b.ofx');
  });

  it('is locked while busy', () => {
    renderTimeline([timelineRow({ files: [read('a.ofx')] })], true);

    expect(screen.getByRole('button', { name: 'Opções de a.ofx' })).toBeDisabled();
  });
});
