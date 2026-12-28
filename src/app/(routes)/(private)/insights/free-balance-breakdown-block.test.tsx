import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FreeBalanceBreakdownBlock } from './free-balance-breakdown-block';

afterEach(cleanup);

describe('FreeBalanceBreakdownBlock', () => {
  it('shows a skeleton while loading and a safe message on error', () => {
    render(<FreeBalanceBreakdownBlock loading error={false} />);
    expect(screen.getByLabelText('Carregando detalhamento do saldo livre')).toBeInTheDocument();
    cleanup();

    render(<FreeBalanceBreakdownBlock loading={false} error />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível detalhar');
  });
});
