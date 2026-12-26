import type { RecentTransactionItem } from '@/api/generated';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TransactionItem } from './transaction-item';

const expense: RecentTransactionItem = {
  id: 't1',
  title: 'Supermercado Extra',
  type: 'expense',
  amount: 4115,
  date: '09/12/2026',
  category: 'Alimentação',
  description: '',
};

afterEach(cleanup);

describe('TransactionItem', () => {
  it('names the transaction and keeps the category as support', () => {
    render(<TransactionItem {...expense} />);

    expect(screen.getByText('Supermercado Extra')).toHaveAttribute('title', 'Supermercado Extra');
    expect(screen.getByText('Alimentação')).toHaveClass('text-muted-foreground');
    expect(screen.getByText('09/12')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s?41,15/)).not.toHaveClass('text-income-strong');
  });

  it('marks only the income with a sign and a color', () => {
    render(<TransactionItem {...expense} type="income" title="Pix de cliente" />);

    expect(screen.getByText(/\+ R\$\s?41,15/)).toHaveClass('text-income-strong');
  });
});
