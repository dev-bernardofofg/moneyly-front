import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { IForecastOverrides } from '@/types/components-cards.type';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FreeBalanceBreakdown } from './free-balance-breakdown';
import { buildFreeBalanceMessages, freeBalanceComposition } from './free-balance-breakdown.helpers';

const makeForecast = (overrides: IForecastOverrides = {}): ForecastResponse => {
  let total = 85000;
  if (overrides.total != null) total = overrides.total;
  let confidence: ForecastResponse['freeBalance']['confidence'] = 'high';
  if (overrides.confidence != null) confidence = overrides.confidence;
  let informedBills: ForecastResponse['freeBalance']['informedBills'] = null;
  if (overrides.informedBills) informedBills = overrides.informedBills;

  return {
    freeBalance: {
      total,
      until: '2026-12-03T03:00:00.000Z',
      confidence,
      components: {
        accountsBalance: 150000,
        otherIncome: 0,
        recurringExpense: 30000,
        cardBills: 35000,
        ...overrides.components,
      },
      nextPayment: null,
      committedAfter: 0,
      informedBills,
      events: [],
      previous: null,
    },
  };
};

const forecastWith = (total: number, components: Record<string, number>) =>
  ({
    freeBalance: {
      total,
      components: {
        recurringExpense: 0,
        cardBills: 0,
        ...components,
      },
    },
  }) as unknown as ForecastResponse;

afterEach(cleanup);

// Intl separa moeda e valor com NBSP.
const messagesOf = (forecast: ForecastResponse) =>
  buildFreeBalanceMessages(forecast).map((message) => message.replace(/\s/g, ' '));

describe('buildFreeBalanceMessages', () => {
  it('explains recurring bills, card bills and other income with contract values', () => {
    const messages = messagesOf(makeForecast({ components: { otherIncome: 20000 } }));

    expect(messages).toEqual([
      'Suas contas recorrentes consomem R$ 300,00 até o próximo salário.',
      'Faturas que vencem até lá somam R$ 350,00.',
      'Outras entradas previstas adicionam R$ 200,00.',
    ]);
  });

  it('names the largest outflow when the free balance is negative', () => {
    const messages = messagesOf(
      makeForecast({ total: -5000, components: { recurringExpense: 5000, cardBills: 10000 } })
    );

    expect(messages[0]).toBe(
      'Saldo Livre negativo: o maior peso vem de faturas de cartão (R$ 100,00).'
    );
  });

  it('warns about low and medium confidence', () => {
    expect(messagesOf(makeForecast({ confidence: 'low' }))).toContain(
      'Confiança baixa: falta definir o salário ou o saldo inicial de alguma conta.'
    );
    expect(messagesOf(makeForecast({ confidence: 'medium' }))).toContain(
      'Confiança média: alguma conta está com dados atrasados. Faça um check-in.'
    );
  });

  it('says nothing affects the window when every component is zero', () => {
    const messages = messagesOf(
      makeForecast({ components: { recurringExpense: 0, cardBills: 0, otherIncome: 0 } })
    );

    expect(messages).toEqual(['Nenhuma conta, fatura ou entrada prevista até o próximo salário.']);
  });
});

describe('FreeBalanceBreakdown', () => {
  it('labels the amount as today and lists every component so the total can be reconstructed', () => {
    render(<FreeBalanceBreakdown forecast={makeForecast()} />);

    expect(screen.getByText(/Livre para gastar hoje, até 03\/12/)).toBeInTheDocument();
    expect(screen.getByText('Saldo das contas').nextSibling).toHaveTextContent('+ R$ 1.500,00');
    expect(screen.getByText('Outras entradas previstas').nextSibling).toHaveTextContent(
      '+ R$ 0,00'
    );
    expect(screen.getByText('Contas recorrentes a pagar').nextSibling).toHaveTextContent(
      '− R$ 300,00'
    );
    expect(screen.getByText('Faturas a pagar').nextSibling).toHaveTextContent('− R$ 350,00');
    expect(screen.getByText('Saldo Livre').nextSibling).toHaveTextContent('R$ 850,00');
  });

  // jsdom não calcula layout: a garantia são as classes (conferido no navegador em 360 px).
  it.each([
    [85000, /^R\$\s850,00$/, 'text-[min(44px,15cqw)]'],
    // Em 360 px, 13 caracteres ainda ficam em 44 px (15cqw passa disso); 14 não.
    [12345678, /^R\$\s123\.456,78$/, 'text-[min(44px,15cqw)]'],
    [-12345678, /^−R\$\s123\.456,78$/, 'text-[min(44px,11cqw)]'],
    [-123456789, /^−R\$\s1\.234\.567,89$/, 'text-[min(44px,11cqw)]'],
  ])('sizes a balance of %i cents to fit a narrow container', (total, text, size) => {
    const { container } = render(<FreeBalanceBreakdown forecast={makeForecast({ total })} />);

    expect(container.firstChild).toHaveClass('@container');
    expect(screen.getAllByText(text)[0]).toHaveClass(size, 'leading-none');
  });

  it('keeps the value right-aligned when a long label wraps it to the next line', () => {
    render(<FreeBalanceBreakdown forecast={makeForecast()} />);

    // jsdom não calcula layout: a garantia é a classe que empurra o valor para a direita.
    expect(screen.getByText('Faturas a pagar').nextSibling).toHaveClass('ml-auto', 'text-right');
  });

  it('tells how much of the card bills was informed and when', () => {
    const forecast = makeForecast({
      informedBills: { amount: 80000, informedAt: '2026-12-13T03:00:00.000Z' },
    });
    render(<FreeBalanceBreakdown forecast={forecast} />);

    expect(screen.getByText('inclui R$ 800,00 informados em 13/12')).toBeInTheDocument();
    expect(screen.getByText('Faturas a pagar').nextSibling).toHaveTextContent('− R$ 350,00');
  });

  it('says nothing about informed bills when there are none', () => {
    render(<FreeBalanceBreakdown forecast={makeForecast()} />);

    expect(screen.queryByText(/informados em/)).not.toBeInTheDocument();
  });

  it('shows a negative accounts balance as a subtraction', () => {
    render(
      <FreeBalanceBreakdown
        forecast={makeForecast({ total: -70000, components: { accountsBalance: -25000 } })}
      />
    );

    expect(screen.getByText('Saldo das contas').nextSibling).toHaveTextContent('− R$ 250,00');
  });

  it('no longer shows reserves, pending overtime or remaining days', () => {
    render(<FreeBalanceBreakdown forecast={makeForecast()} />);

    expect(screen.queryByText(/reserva/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/horas extras pendentes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/dias restantes|por dia/i)).not.toBeInTheDocument();
  });
});

describe('freeBalanceComposition', () => {
  it('splits the period money into free and committed, summing to the whole', () => {
    const composition = freeBalanceComposition(
      forecastWith(50000, { recurringExpense: 30000, cardBills: 20000 })
    );

    expect(composition.periodMoney).toBe(100000);
    expect(composition.shortfall).toBe(0);
    expect(composition.segments.map((segment) => [segment.key, segment.value])).toEqual([
      ['free', 50000],
      ['recurring', 30000],
      ['cards', 20000],
    ]);
  });

  it('reports the shortfall when commitments exceed the period money', () => {
    const composition = freeBalanceComposition(forecastWith(-10000, { recurringExpense: 30000 }));

    expect(composition.shortfall).toBe(10000);
    expect(composition.segments.map((segment) => segment.key)).toEqual(['recurring']);
  });
});
