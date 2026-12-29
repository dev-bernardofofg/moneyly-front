import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { OvertimeGaugePanel } from './overtime-gauge-panel';

afterEach(cleanup);

const summary = { fill: 0.5, caption: '50% do seu maior mês (set, 79h)' };
const comparison = {
  pill: { direction: 'up', tone: 'good', text: '11h a mais que novembro até aqui' },
  note: null,
} as const;

describe('OvertimeGaugePanel', () => {
  it('shows the amount big and the hours below', () => {
    render(
      <OvertimeGaugePanel
        swapKey="2026-12"
        amount={123450}
        minutes={2370}
        days={14}
        summary={summary}
        comparison={comparison}
      >
        <p>pagamento</p>
      </OvertimeGaugePanel>
    );

    expect(screen.getByRole('region', { name: 'Total do mês' })).toBeInTheDocument();
    expect(screen.getByText(/^R\$\s1\.234,50$/)).toHaveClass('text-[10cqw]', 'text-foreground');
    expect(screen.getByText('39h30 em 14 dias')).toHaveClass('text-muted-foreground');
    expect(screen.getByRole('img')).toHaveAccessibleName(
      /^R\$\s1\.234,50, 39h 30min em 14 dias, 50% do seu maior mês \(set, 79h\)$/
    );
    expect(screen.getByText(summary.caption)).toBeInTheDocument();
    expect(screen.getByText(comparison.pill.text)).toBeInTheDocument();
    expect(screen.getByText('pagamento')).toBeInTheDocument();
  });

  it('caps the gauge at 200px below the tablet width and at 172px with company blocks', () => {
    render(
      <OvertimeGaugePanel
        swapKey="2026-12"
        amount={123450}
        minutes={2370}
        days={14}
        summary={summary}
        comparison={comparison}
      >
        <div data-company-blocks />
      </OvertimeGaugePanel>
    );

    expect(screen.getByRole('img').closest('[class*="max-w-[210px]"]')).toHaveClass(
      'group-has-[[data-company-blocks]]/gauge:max-w-[172px]',
      'max-tablet:max-w-[200px]',
      'max-tablet:group-has-[[data-company-blocks]]/gauge:max-w-[200px]'
    );
  });

  it('says one day in the singular, without caption, and shrinks a long amount', () => {
    render(
      <OvertimeGaugePanel
        swapKey="2026-12"
        amount={12345600}
        minutes={45}
        days={1}
        summary={{ fill: 1, caption: null }}
        comparison={{ pill: null, note: 'Sem novembro para comparar' }}
      />
    );

    expect(screen.getByText('0h45 em 1 dia')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAccessibleName(/^R\$\s123\.456,00, 0h 45min em 1 dia$/);
    expect(screen.getByText(/^R\$\s123\.456,00$/)).toHaveClass('text-[8.5cqw]');
    expect(screen.getByText('Sem novembro para comparar')).toHaveClass('text-muted-foreground');
  });
});
