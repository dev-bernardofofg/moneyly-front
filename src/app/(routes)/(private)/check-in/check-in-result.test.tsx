import type { ICheckInResultProps } from '@/types/routes-check-in.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckInResult } from './check-in-result';
import { importItem, importPreview, readFile } from './check-in.fixtures';

afterEach(cleanup);

const saved = (items = [importItem()]) =>
  readFile('a.ofx', importPreview(items), { status: 'done' });

const renderResult = (changes: Partial<ICheckInResultProps> = {}) => {
  const props: ICheckInResultProps = {
    balance: { before: 10000, after: { total: 25000, fill: 0.5 } },
    files: [saved()],
    categoryNames: new Map([['market', 'Mercado']]),
    savingsChecks: [],
    openBillChecks: [],
    onRestart: vi.fn(),
    ...changes,
  };
  render(<CheckInResult {...props} />);
  return props;
};

describe('CheckInResult', () => {
  it('shows what came in by category and the free balance compared with before', () => {
    renderResult();

    expect(screen.getByRole('img', { name: /^Mercado, R\$\s25,00/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Saldo Livre: R\$\s250,00, 50%/ })).toBeInTheDocument();
    expect(screen.getByText(/^antes R\$\s100,00$/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s150,00 a mais/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says there is no new expense', () => {
    renderResult({ files: [saved([importItem({ type: 'income' })])] });

    expect(screen.getByText('Nenhum gasto novo')).toBeInTheDocument();
  });

  it('says that the categories did not load, unless there is no new expense', () => {
    renderResult({ categoryNames: null });
    expect(
      screen.getByText('Os gastos foram salvos, mas as categorias não carregaram.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /R\$\s25,00/ })).not.toBeInTheDocument();
    cleanup();

    renderResult({ categoryNames: null, files: [saved([importItem({ type: 'income' })])] });
    expect(screen.getByText('Nenhum gasto novo')).toBeInTheDocument();
    expect(screen.queryByText(/categorias não carregaram/)).not.toBeInTheDocument();
  });

  it('shows only the balance after when there is none from before', () => {
    renderResult({ balance: { before: null, after: { total: 25000, fill: 0.5 } } });

    expect(screen.getByRole('img', { name: /^Saldo Livre/ })).toBeInTheDocument();
    expect(screen.queryByText(/^antes/)).not.toBeInTheDocument();
  });

  it('warns in place of the gauge when the balance after could not be read', () => {
    renderResult({ balance: { before: 10000, after: null } });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Importação concluída, mas não foi possível atualizar o Saldo Livre.'
    );
    expect(screen.queryByRole('img', { name: /^Saldo Livre/ })).not.toBeInTheDocument();
  });

  it('lists the savings and open bill checks', () => {
    renderResult({
      savingsChecks: [
        { accountId: 's', name: 'Caixinha Exemplo', estimated: 100, informed: 100, error: null },
      ],
      openBillChecks: [
        {
          accountId: 'c',
          name: 'Cartão B',
          amount: 100,
          dueDate: '2026-12-10T15:00:00.000Z',
          error: 'Sem resposta',
        },
      ],
    });

    expect(screen.getByRole('list', { name: 'Caixinhas conferidas' })).toHaveTextContent(
      'Caixinha Exemplo: igual à estimativa'
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cartão B: Sem resposta');
  });

  it('goes home or starts another check-in', () => {
    const { onRestart } = renderResult();

    expect(screen.getByRole('link', { name: 'Ir para o Início' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Novo check-in' }));

    expect(onRestart).toHaveBeenCalledOnce();
  });
});
