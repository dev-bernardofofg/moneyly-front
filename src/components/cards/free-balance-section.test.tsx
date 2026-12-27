import type { Account } from '@/api/generated/types/Account';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { IFreeBalanceSectionProps } from '@/types/components-cards.type';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreeBalanceSection } from './free-balance-section';

vi.mock('@/forms/upsert-overtime.form', () => ({
  UpsertOvertimeForm: () => <div>Formulário de horas</div>,
}));

const today = '2026-11-11';

const makeForecast = (
  overrides: Partial<ForecastResponse['freeBalance']> = {}
): ForecastResponse => ({
  freeBalance: {
    total: 85000,
    until: '2026-12-03T03:00:00.000Z',
    confidence: 'high',
    components: {
      accountsBalance: 100000,
      otherIncome: 0,
      recurringExpense: 5000,
      cardBills: 10000,
    },
    nextPayment: {
      date: '2026-12-03T03:00:00.000Z',
      salary: 500000,
      overtime: 40000,
      total: 540000,
    },
    committedAfter: 30000,
    informedBills: null,
    events: [],
    previous: null,
    ...overrides,
  },
});

const accounts = [
  {
    id: 'a1',
    name: 'Inter',
    type: 'checking',
    isActive: true,
    dataThrough: '2026-11-10T03:00:00.000Z',
    freshness: 'fresh',
  },
  {
    id: 'a2',
    name: 'Nubank',
    type: 'credit_card',
    isActive: true,
    dataThrough: '2026-11-02T03:00:00.000Z',
    freshness: 'stale',
  },
] as Account[];

const renderSection = (
  overrides: Partial<ForecastResponse['freeBalance']> = {},
  props: Partial<IFreeBalanceSectionProps> = {}
) =>
  render(
    <FreeBalanceSection
      forecast={makeForecast(overrides)}
      accounts={accounts}
      today={today}
      loading={false}
      error={false}
      {...props}
    />
  );

const filledTicks = () =>
  screen.getByRole('img', { name: /Saldo Livre/ }).querySelectorAll('[data-filled="true"]');

afterEach(cleanup);

describe('FreeBalanceSection', () => {
  it('shows the amount, the end of the window and the data freshness', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={accounts}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByText('R$ 850,00')).toBeInTheDocument();
    expect(screen.getByText(/até 03\/12/)).toBeInTheDocument();
    expect(screen.getByText('Dados até 02/11 · Nubank há 9 dias')).toBeInTheDocument();
    expect(screen.getByText(/confiança alta/)).toBeInTheDocument();
  });

  it('shows the daily amount inside the gauge and leaves the other numbers out', () => {
    renderSection();

    const gauge = screen.getByRole('img', { name: /Saldo Livre/ }).parentElement!;
    expect(within(gauge).getByText(/^≈\sR\$\s38,64 por dia$/)).toBeInTheDocument();
    expect(screen.getByText(/faltam 22 dias/)).not.toHaveTextContent('por dia');
    expect(screen.queryByText('Próximo pagamento')).not.toBeInTheDocument();
    expect(screen.queryByText('Faturas depois de 03/12')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Cadastrar salário' })).not.toBeInTheDocument();
  });

  it('keeps the three numbers on the onboarding', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        today={today}
        loading={false}
        error={false}
        compact
      />
    );

    expect(screen.getByText('Por dia')).toBeInTheDocument();
    expect(screen.getByText('Próximo pagamento')).toBeInTheDocument();
    expect(screen.getByText('Faturas depois de 03/12')).toBeInTheDocument();
    expect(screen.getByText('R$ 300,00')).toBeInTheDocument();
    expect(screen.getByText('R$ 850,00').closest('section')).toHaveClass('bg-highlight');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('asks for the salary when there is none', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast({ nextPayment: null, confidence: 'low' })}
        accounts={accounts}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByRole('link', { name: 'Cadastrar salário' })).toHaveAttribute(
      'href',
      '/recurring-transactions'
    );
  });

  it('links to the check-in and opens the overtime form without leaving the page', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={accounts}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByRole('link', { name: 'Fazer check-in' })).toHaveAttribute(
      'href',
      '/check-in'
    );
    expect(screen.getByRole('button', { name: 'Registrar horas' })).toBeInTheDocument();
  });

  it.each([
    ['normal', false],
    ['compact', true],
  ])('shows how it is calculated in a dialog on the %s card', async (_, compact) => {
    renderSection({}, { compact });
    const trigger = screen.getByRole('button', { name: 'Ver como é calculado' });
    expect(trigger).toHaveClass('min-h-11');

    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Como é calculado' });
    expect(within(dialog).getByText('Saldo das contas')).toBeVisible();
    expect(within(dialog).getByText('Contas recorrentes a pagar')).toBeVisible();
    expect(within(dialog).getByText('Faturas a pagar')).toBeVisible();
    expect(within(dialog).getByText('Saldo Livre').nextSibling).toHaveTextContent('R$ 850,00');
    expect(within(dialog).queryByText('Ver o cálculo completo')).not.toBeInTheDocument();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  // Como no onboarding, que mostra o cartão dentro de um diálogo que não fecha com Esc.
  it('closes only the breakdown on Esc inside a dialog that ignores it', async () => {
    const onOuterOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOuterOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogTitle>Configuração inicial</DialogTitle>
          <FreeBalanceSection
            forecast={makeForecast()}
            today={today}
            loading={false}
            error={false}
            compact
          />
        </DialogContent>
      </Dialog>
    );
    const trigger = screen.getByRole('button', { name: 'Ver como é calculado' });

    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Como é calculado' })).toBeInTheDocument();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'Como é calculado' })).not.toBeInTheDocument();
    const outer = screen.getByRole('dialog', { name: 'Configuração inicial' });
    expect(onOuterOpenChange).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(outer).toContainElement(trigger);
  });

  it('uses text colors that pass WCAG over the glass card', () => {
    const { rerender } = render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={accounts}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByText('R$ 850,00').closest('section')).toHaveClass('glass');
    expect(screen.getByText('R$ 850,00').closest('section')).not.toHaveClass('bg-highlight');
    expect(screen.getByText('R$ 850,00')).toHaveClass('text-foreground');
    expect(screen.getByText(/confiança alta/)).toHaveClass('text-muted-foreground');

    rerender(
      <FreeBalanceSection
        forecast={makeForecast({ total: -100 })}
        accounts={accounts}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByText(/[-−]R\$\s1,00|R\$\s[-−]1,00/)).toHaveClass('text-expense-strong');
  });

  it('says there is no active account only after /accounts answers', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={[]}
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.getByText('Nenhuma conta ativa')).toBeInTheDocument();
  });

  it('does not claim there is no account while /accounts is loading', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={[]}
        accountsLoading
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.queryByText('Nenhuma conta ativa')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Carregando contas')).toBeInTheDocument();
  });

  it('does not claim there is no account when /accounts fails', () => {
    render(
      <FreeBalanceSection
        forecast={makeForecast()}
        accounts={[]}
        accountsError
        today={today}
        loading={false}
        error={false}
      />
    );

    expect(screen.queryByText('Nenhuma conta ativa')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as contas.');
  });

  it('shows a skeleton while the query is pending', () => {
    render(<FreeBalanceSection today={today} loading error={false} />);

    expect(screen.getByLabelText('Carregando saldo livre')).toBeInTheDocument();
    expect(screen.queryByText('R$ 850,00')).not.toBeInTheDocument();
  });

  it('keeps every skeleton inside the card', () => {
    const { unmount } = render(<FreeBalanceSection today={today} loading error={false} />);

    expect(screen.getByLabelText('Carregando saldo livre').children[1]).toHaveClass('max-w-full');

    unmount();
    renderSection({}, { accountsLoading: true });

    expect(screen.getByLabelText('Carregando contas')).toHaveClass('max-w-full');
  });

  it('shows a safe message when the query fails', () => {
    render(<FreeBalanceSection today={today} loading={false} error />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível calcular quanto está livre para gastar.'
    );
  });

  it('draws the share still free on a gauge labelled with the amount', () => {
    renderSection();

    expect(
      screen.getByRole('img', { name: /Saldo Livre: R\$\s850,00, 85% do dinheiro ainda livre/ })
    ).toBeInTheDocument();
    // 85.000 de 100.000 em 44 traços.
    expect(filledTicks()).toHaveLength(37);
    expect(screen.queryByText('vai faltar')).not.toBeInTheDocument();
    expect(screen.queryByText('Valor de hoje')).not.toBeInTheDocument();
  });

  it('warns when money will run out', () => {
    renderSection({ total: -32000 });

    expect(screen.getByText('vai faltar')).toBeInTheDocument();
    expect(filledTicks()).toHaveLength(0);
  });

  it('does not call a negative balance free to spend', () => {
    renderSection({ total: -32000 });

    expect(screen.getByText('até 03/12 · faltam 22 dias')).toBeInTheDocument();
    expect(screen.queryByText(/livre para gastar/)).not.toBeInTheDocument();
  });

  it.each([
    [1234567, /^R\$\s12\.345,67$/, 'text-[10cqw]'],
    [-1234567, /^−R\$\s12\.345,67$/, 'text-[8.5cqw]'],
  ])('sizes a balance of %i cents to stay off the ticks', (total, text, size) => {
    renderSection({ total });

    expect(screen.getByText(text)).toHaveClass(size, 'leading-none');
  });

  it('leaves the gauge empty without a base, with no shortage warning', () => {
    renderSection({
      total: 0,
      components: { accountsBalance: 0, otherIncome: 0, recurringExpense: 0, cardBills: 0 },
    });

    expect(filledTicks()).toHaveLength(0);
    expect(screen.queryByText('vai faltar')).not.toBeInTheDocument();
  });

  it('shows how it compares to the previous period', () => {
    renderSection({
      total: 124000,
      previous: { date: '2026-11-25T03:00:00.000Z', total: 105000, confidence: 'high' },
    });

    expect(screen.getByText('18% que no período passado')).toBeInTheDocument();
  });

  it('lets a change in reais wrap instead of overflowing the narrow column', () => {
    renderSection({
      total: -100,
      previous: { date: '2026-11-25T03:00:00.000Z', total: 1234467, confidence: 'high' },
    });

    const pill = screen.getByText(/R\$\s12\.345,67 a menos que no período passado/);
    expect(pill).toHaveClass('whitespace-normal', 'max-w-full', 'shrink');
    expect(pill).not.toHaveClass('whitespace-nowrap', 'shrink-0');
  });

  it('says the value is from today on a past period', () => {
    renderSection({}, { isPastPeriod: true });

    expect(screen.getByText('Valor de hoje')).toBeInTheDocument();
  });
});
