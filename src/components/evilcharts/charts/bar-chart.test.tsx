import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EvilBarChart } from './bar-chart';

const DATA = [
  { name: 'Jan', total: 100000 },
  { name: 'Fev', total: 250000 },
];
const CONFIG = { total: { label: 'Total', colors: { light: ['#4D6B00'], dark: ['#C6F432'] } } };

afterEach(cleanup);

const TICK_FORMATTER = (value: number | string) => `R$ ${value}`;

const valueTicks = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.recharts-cartesian-axis-tick-value')).filter((tick) =>
    tick.textContent?.startsWith('R$ ')
  );

describe('EvilBarChart value axis', () => {
  it('draws the value axis with the formatter of the caller', () => {
    const { container } = render(
      <EvilBarChart
        data={DATA}
        chartConfig={CONFIG}
        xDataKey="name"
        ariaLabel="Total por mês"
        hideLegend
        yAxisProps={{ tickFormatter: TICK_FORMATTER, width: 80 }}
      />
    );

    expect(valueTicks(container).length).toBeGreaterThan(0);
  });

  it('leaves the value axis out when the caller hides it', () => {
    const { container } = render(
      <EvilBarChart
        data={DATA}
        chartConfig={CONFIG}
        xDataKey="name"
        ariaLabel="Total por mês"
        hideLegend
        hideYAxis
        yAxisProps={{ tickFormatter: TICK_FORMATTER, width: 80 }}
      />
    );

    expect(valueTicks(container)).toHaveLength(0);
  });
});

describe('EvilBarChart accessible name', () => {
  it('names the chart for assistive technology', () => {
    render(
      <EvilBarChart data={DATA} chartConfig={CONFIG} xDataKey="name" ariaLabel="Total por mês" />
    );

    expect(screen.getByRole('application', { name: 'Total por mês' })).toBeInTheDocument();
  });

  it('gives two charts on the same page different ids', () => {
    const { container } = render(
      <>
        <EvilBarChart data={DATA} chartConfig={CONFIG} xDataKey="name" ariaLabel="Um" hideLegend />
        <EvilBarChart
          data={DATA}
          chartConfig={CONFIG}
          xDataKey="name"
          ariaLabel="Dois"
          hideLegend
        />
      </>
    );

    const ids = Array.from(container.querySelectorAll('[id]')).map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
