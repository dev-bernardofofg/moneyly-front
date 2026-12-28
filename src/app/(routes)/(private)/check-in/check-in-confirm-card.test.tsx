import type { ICheckInFile } from '@/types/routes-check-in.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckInConfirmCard } from './check-in-confirm-card';
import { importItem, importPreview, readFile } from './check-in.fixtures';
import { listSalaryRows } from './check-in.helpers';

afterEach(cleanup);

const SALARY = {
  recurringTransactionId: 'salary',
  occurrenceDate: '2026-12-05T15:00:00.000Z',
  periodStart: '2026-12-05T15:00:00.000Z',
  periodEnd: '2027-01-05T15:00:00.000Z',
};

const paycheck = importItem({
  externalId: 'pay',
  title: 'Empresa Exemplo',
  type: 'income',
  amount: 500000,
  salaryOf: SALARY,
  salarySuggested: true,
});
const refund = importItem({ externalId: 'refund', type: 'income', amount: 1500 });

const statement = (name = 'a.ofx', changes: Partial<ICheckInFile> = {}) =>
  readFile(name, importPreview([paycheck, refund, importItem()]), changes);

const renderCard = (files: ICheckInFile[], changes = {}) => {
  const props = {
    files,
    openCount: 0,
    importing: false,
    canConfirm: true,
    salary: { rows: listSalaryRows(files), onChange: vi.fn() },
    onConfirm: vi.fn(),
    ...changes,
  };
  render(<CheckInConfirmCard {...props} />);
  return props;
};

const amountOf = (label: string) => screen.getByText(label).nextElementSibling;

describe('CheckInConfirmCard', () => {
  it('counts what was read and takes the marked salary out of the other income', () => {
    renderCard([statement()]);

    expect(screen.getByText('Lidos em 1 arquivo')).toBeInTheDocument();
    expect(screen.getByText('3 lançamentos')).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('listitem')
        .slice(0, 3)
        .map((item) => item.textContent)
    ).toEqual(['3sozinhos', '0com você', '0repetidos']);
    expect(amountOf('Outras entradas')).toHaveTextContent(/^\+ R\$\s15,00$/);
    expect(amountOf('Saídas')).toHaveTextContent(/^− R\$\s25,00$/);
  });

  it('counts a line that comes in two files once, salary included', () => {
    renderCard([statement('a.ofx'), statement('b.ofx')]);

    expect(screen.getByText('Lidos em 2 arquivos')).toBeInTheDocument();
    expect(screen.getByText('6 lançamentos')).toBeInTheDocument();
    for (const stat of ['3sozinhos', '0com você', '3repetidos']) {
      expect(
        screen.getAllByRole('listitem').filter(({ textContent }) => textContent === stat)
      ).toHaveLength(1);
    }
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(amountOf('Outras entradas')).toHaveTextContent(/^\+ R\$\s15,00$/);
    expect(amountOf('Saídas')).toHaveTextContent(/^− R\$\s25,00$/);
  });

  it('shows the salary box with the amount and the period, and lets it be unmarked', () => {
    const { salary } = renderCard([statement()]);

    const box = screen.getByRole('checkbox', { name: /Empresa Exemplo.*R\$\s5\.000,00/ });
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription('conta no período de 05/12 a 04/01');
    fireEvent.click(box);

    expect(salary.onChange).toHaveBeenCalledWith('a.ofx', 'pay', false);
  });

  it('writes the whole name of a salary candidate', () => {
    renderCard([statement()]);

    expect(screen.getByText(/^Empresa Exemplo/)).not.toHaveClass('truncate');
  });

  it('names the salary choice where it can be seen', () => {
    renderCard([statement()]);

    expect(screen.getByText('Salário')).toBeVisible();
    expect(screen.getByRole('list', { name: 'Salário' })).toBeInTheDocument();
  });

  it('tells apart two entries with the same name and amount by their day', () => {
    const entry = (externalId: string, date: string, salarySuggested: boolean) =>
      importItem({ ...paycheck, externalId, date, salarySuggested });
    const { salary } = renderCard([
      readFile(
        'a.ofx',
        importPreview([
          entry('first', '2026-12-04T15:00:00.000Z', true),
          entry('second', '2026-12-06T15:00:00.000Z', false),
        ])
      ),
    ]);

    expect(
      screen.getByRole('checkbox', { name: /Empresa Exemplo.*04\/12.*5\.000,00/ })
    ).toBeChecked();
    const other = screen.getByRole('checkbox', { name: /Empresa Exemplo.*06\/12.*5\.000,00/ });
    expect(other).not.toBeChecked();
    expect(screen.getAllByText('conta no período de 05/12 a 04/01')).toHaveLength(1);
    fireEvent.click(other);

    expect(salary.onChange).toHaveBeenCalledWith('a.ofx', 'second', true);
  });

  it('after a partial save counts only the file that failed and offers to try again', () => {
    const saved = readFile('a.ofx', importPreview([importItem(), refund]), { status: 'done' });
    const failed = readFile('b.ofx', importPreview([importItem()]), { status: 'confirmFailed' });
    renderCard([saved, failed]);

    expect(screen.getByText('Ainda não salvo')).toBeInTheDocument();
    expect(screen.getByText('1 lançamento')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled();
    expect(screen.queryByText(/Nada é salvo antes disso/)).not.toBeInTheDocument();
  });

  it('says only that nothing is saved before confirming when nothing is pending', () => {
    renderCard([statement()]);

    expect(screen.getByText('Nada é salvo antes disso.')).toBeInTheDocument();
  });

  it('does not say that nothing is saved while saving', () => {
    renderCard([statement()], { importing: true, openCount: 1 });

    expect(
      screen.getByText('O que ficar em aberto entra como lançamento comum.')
    ).toBeInTheDocument();
  });

  it.each([
    { name: 'before anything is saved', others: [], note: /^1 arquivo.*Nada é salvo antes disso/ },
    {
      name: 'after a partial save',
      others: [statement('b.ofx', { status: 'done' })],
      note: /^1 arquivo fica de fora\.$/,
    },
  ])('shows no numbers when no file is ready, $name', ({ others, note }) => {
    const missing = readFile('a.ofx', importPreview([importItem({ suggestedCategoryId: null })]));
    renderCard([missing, ...others], { canConfirm: false });

    expect(
      screen.getByRole('heading', { name: 'Nada pronto para salvar ainda' })
    ).toBeInTheDocument();
    expect(screen.queryByText(/lançamentos?$|Lidos em|Ainda não salvo/)).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText('Outras entradas')).not.toBeInTheDocument();
    expect(screen.queryByText('Saídas')).not.toBeInTheDocument();
    expect(screen.getByText(note)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar check-in' })).toBeDisabled();
  });

  it.each([
    [1, '1 arquivo fica de fora.'],
    [2, '2 arquivos ficam de fora.'],
  ])('writes the three notes in order with %i left out', (total, left) => {
    const broken = Array.from({ length: total }, (_, index) =>
      readFile(`x${index}.ofx`, importPreview([]), { status: 'failed' })
    );
    renderCard([statement(), ...broken], { openCount: 1 });

    expect(
      screen.getByText(
        `${left} O que ficar em aberto entra como lançamento comum. Nada é salvo antes disso.`
      )
    ).toBeInTheDocument();
  });

  it('confirms on click', () => {
    const { onConfirm } = renderCard([statement()]);

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar check-in' }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it.each([{ canConfirm: false }, { importing: true }])('locks the button with %o', (changes) => {
    renderCard([statement()], changes);

    expect(screen.getByRole('button', { name: 'Confirmar check-in' })).toBeDisabled();
  });
});
