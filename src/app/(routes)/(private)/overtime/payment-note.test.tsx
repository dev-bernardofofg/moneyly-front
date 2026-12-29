import type { PaymentNote } from '@/types/routes-overtime.type';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PaymentNoteCard } from './payment-note';

afterEach(cleanup);

const next = (daysLeft: number): PaymentNote => ({
  kind: 'next',
  date: '2027-01-05',
  daysLeft,
  salary: 520000,
  overtime: 173250,
  total: 693250,
});
const december = { month: 12, year: 2026 };
const card = () => screen.getByTestId('payment-note');

describe('PaymentNoteCard', () => {
  it('shows the next payment sum and legend', () => {
    render(
      <PaymentNoteCard
        note={next(7)}
        monthYear={december}
        amount={173250}
        companyName={null}
        isLoading={false}
      />
    );

    expect(screen.getByText('Cai em 05/01, em 7 dias')).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s6\.932,50$/)).toBeInTheDocument();
    expect(screen.getByText(/^Salário R\$\s5\.200,00$/)).toBeInTheDocument();
    expect(screen.getByText(/^Horas de dezembro R\$\s1\.732,50$/)).toBeInTheDocument();
  });

  it.each([
    [0, 'Cai hoje, 05/01'],
    [1, 'Cai amanhã, 05/01'],
  ])('counts %i days as "%s"', (daysLeft, title) => {
    render(
      <PaymentNoteCard
        note={next(daysLeft)}
        monthYear={december}
        amount={0}
        companyName={null}
        isLoading={false}
      />
    );

    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it('says all companies when filtered', () => {
    render(
      <PaymentNoteCard
        note={next(7)}
        monthYear={december}
        amount={66150}
        companyName="Ateliê Cambuí"
        isLoading={false}
      />
    );

    expect(screen.getByText(/^R\$\s6\.932,50$/)).toBeInTheDocument();
    expect(
      screen.getByText(/^Horas de dezembro, todas as empresas R\$\s1\.732,50$/)
    ).toBeInTheDocument();
    expect(card()).not.toHaveTextContent('661,50');
  });

  it.each([
    [false, 'Entra no salário de fevereiro'],
    [true, 'Entrou no salário de fevereiro'],
  ])('shows only the hours value for other months (entered: %s)', (hasEntered, title) => {
    render(
      <PaymentNoteCard
        note={{ kind: 'entry', hasEntered, salaryMonth: 2 }}
        monthYear={{ month: 1, year: 2027 }}
        amount={66150}
        companyName={null}
        isLoading={false}
      />
    );

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s661,50$/)).toBeInTheDocument();
    expect(screen.getByText('Horas de janeiro')).toBeInTheDocument();
    expect(card()).not.toHaveTextContent('Salário');
  });

  it('names the filtered company on other months', () => {
    render(
      <PaymentNoteCard
        note={{ kind: 'entry', hasEntered: true, salaryMonth: 12 }}
        monthYear={{ month: 11, year: 2026 }}
        amount={66150}
        companyName="Ateliê Cambuí"
        isLoading={false}
      />
    );

    expect(screen.getByText('Horas de novembro de Ateliê Cambuí')).toBeInTheDocument();
  });

  it('shows nothing to add with zero hours', () => {
    render(
      <PaymentNoteCard
        note={{ kind: 'entry', hasEntered: false, salaryMonth: 2 }}
        monthYear={{ month: 1, year: 2027 }}
        amount={0}
        companyName={null}
        isLoading={false}
      />
    );

    expect(screen.getByText('Nada a somar ainda')).toBeInTheDocument();
    expect(card()).not.toHaveTextContent('R$');
  });

  it('shows only a skeleton while the forecast loads', () => {
    render(
      <PaymentNoteCard
        note={{ kind: 'entry', hasEntered: false, salaryMonth: 1 }}
        monthYear={december}
        amount={173250}
        companyName={null}
        isLoading
      />
    );

    expect(screen.getByRole('status', { name: 'Carregando pagamento' })).toBeInTheDocument();
    expect(screen.queryByText(/salário/)).not.toBeInTheDocument();
  });
});
