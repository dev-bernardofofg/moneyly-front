import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChartContainer, type ChartConfig } from './chart';
import { ChartTooltipContent } from './tooltip';

afterEach(cleanup);

const CONFIG: ChartConfig = {
  current: { label: 'Atual', colors: { light: ['#4D6B00'], dark: ['#C6F432'] } },
  forecast: { label: 'Previsto', colors: { light: ['#8A2BE2'], dark: ['#B57BFF'] } },
};

const renderTooltip = (values: { current: number; forecast: number }) =>
  render(
    <ChartContainer config={CONFIG}>
      <ChartTooltipContent
        active
        label="Jan"
        payload={[
          {
            graphicalItemId: 'current',
            dataKey: 'current',
            name: 'current',
            value: values.current,
          },
          {
            graphicalItemId: 'forecast',
            dataKey: 'forecast',
            name: 'forecast',
            value: values.forecast,
          },
        ]}
      />
    </ChartContainer>
  );

describe('ChartTooltipContent', () => {
  it('leaves out the series that are zero when another one has a value', () => {
    renderTooltip({ current: 500, forecast: 0 });

    expect(screen.getByText('Atual')).toBeInTheDocument();
    expect(screen.queryByText('Previsto')).not.toBeInTheDocument();
  });

  it('keeps every series when all of them are zero', () => {
    renderTooltip({ current: 0, forecast: 0 });

    expect(screen.getByText('Atual')).toBeInTheDocument();
    expect(screen.getByText('Previsto')).toBeInTheDocument();
  });
});
