import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IRhythmData } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { cumulativeByDay } from './rhythm-chart.helpers';
import { RhythmPanel } from './rhythm-panel';

beforeEach(stubChartSize);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const shift = (day: string, minutes: number, id = day): OvertimeRecord => {
  const [year, month] = day.split('-').map(Number);
  return {
    id,
    userId: 'user',
    companyId: 'studio',
    description: null,
    startTime: `${day}T15:00:00Z`,
    endTime: `${day}T16:00:00Z`,
    hoursWorked: (minutes / 60).toFixed(2),
    hourlyRateSnapshot: 3000,
    amount: minutes * 50,
    month,
    year,
    transactionId: null,
    createdAt: `${day}T15:00:00Z`,
    updatedAt: `${day}T15:00:00Z`,
    company: { id: 'studio', name: 'Estúdio Farol' },
  };
};

const previous = [shift('2026-11-03', 90)];

const data: IRhythmData = {
  viewed: { month: 12, year: 2026 },
  records: [shift('2026-12-01', 120), shift('2026-12-29', 255), shift('2026-12-29', 130, 'noite')],
  previous,
  average: cumulativeByDay(previous),
  averageMonths: 7,
  today: '2026-12-29',
};

const renderPanel = (changes: Partial<IRhythmData> = {}, onSelectDay = vi.fn()) => {
  const view = render(
    <RhythmPanel
      swapKey="2026-12"
      data={{ ...data, ...changes }}
      selectedDay="2026-12-29"
      onSelectDay={onSelectDay}
    />
  );
  return { ...view, onSelectDay };
};

const chart = () =>
  screen.getByRole('group', {
    name: 'Gráfico de horas por dia. Use as setas para escolher o dia e Enter para abrir.',
  });
const line = (name: string) => chart().querySelector(`[data-line="${name}"]`);
const announcement = () => chart().querySelector('[aria-live="polite"]');

describe('RhythmPanel', () => {
  it('draws current, previous and average with different dashes', () => {
    renderPanel();

    expect(line('current')).not.toHaveAttribute('stroke-dasharray');
    expect(line('current')).toHaveAttribute('stroke-width', '3');
    expect(line('previous')).toHaveAttribute('stroke-dasharray', '6 5');
    expect(line('average')).toHaveAttribute('stroke-dasharray', '0.1 6');
    // Mês corrente: a linha cheia para hoje (29); as outras vão até o fim (31).
    expect(line('current')!.getAttribute('d')!.split('L')).toHaveLength(29);
    expect(line('previous')!.getAttribute('d')!.split('L')).toHaveLength(31);
    expect(chart().querySelectorAll('rect')).toHaveLength(3);
    expect(chart().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(chart()).toHaveAttribute('tabindex', '0');
    for (const name of ['Dezembro', 'Novembro', 'Média de 7 meses']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(
      screen.getByText('3 plantões em 2 dias · 2h50 por plantão. Somadas em cima, por dia embaixo')
    ).toBeInTheDocument();
  });

  it('marks the bars of the selected day with an outline, not only opacity', () => {
    renderPanel();
    const [first, ...selected] = chart().querySelectorAll('rect');

    expect(first).not.toHaveClass('stroke-foreground');
    expect(selected).toHaveLength(2);
    for (const bar of selected) expect(bar).toHaveClass('stroke-foreground');
  });

  it('moves with the arrows and picks with enter', () => {
    const { onSelectDay } = renderPanel();

    fireEvent.focus(chart());
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    fireEvent.keyDown(chart(), { key: 'Enter' });

    expect(onSelectDay).toHaveBeenCalledWith('2026-12-27');
  });

  it('stops at the first and the last day of the month', () => {
    const { onSelectDay } = renderPanel();

    fireEvent.focus(chart());
    for (let press = 0; press < 5; press += 1) fireEvent.keyDown(chart(), { key: 'ArrowRight' });
    fireEvent.keyDown(chart(), { key: 'Enter' });

    expect(onSelectDay).toHaveBeenCalledWith('2026-12-31');
  });

  it('announces the day', () => {
    renderPanel();
    expect(announcement()).toHaveTextContent('');

    fireEvent.focus(chart());
    expect(announcement()).toHaveTextContent('Terça, 29/12');

    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    expect(announcement()).toHaveTextContent('Segunda, 28/12');
    expect(announcement()).toHaveTextContent('Sem plantão');

    fireEvent.keyDown(chart(), { key: 'Escape' });
    expect(announcement()).toHaveTextContent('');
  });

  it('shows the day under the pointer without announcing it, and picks it on click', () => {
    const { onSelectDay } = renderPanel();

    // jsdom deixa a caixa em x = 0; com 900px de largura, o primeiro dia fica logo depois do eixo.
    fireEvent.pointerMove(chart(), { clientX: 35 });
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Terça, 01/12');
    expect(announcement()).toHaveTextContent('');

    fireEvent.click(chart(), { clientX: 35, detail: 1 });
    expect(onSelectDay).toHaveBeenCalledWith('2026-12-01');

    fireEvent.pointerLeave(chart());
    expect(screen.queryByTestId('chart-tooltip')).toBeNull();
  });

  it('picks the announced day on a click without pointer position', () => {
    const { onSelectDay } = renderPanel();

    // Ativação do leitor de tela: detail 0 e clientX 0.
    fireEvent.click(chart());
    expect(onSelectDay).toHaveBeenLastCalledWith('2026-12-29');

    fireEvent.focus(chart());
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    fireEvent.click(chart());
    expect(onSelectDay).toHaveBeenLastCalledWith('2026-12-28');
  });

  it('does not announce the selected day when a tap focuses the chart', () => {
    renderPanel();

    // Ordem do toque: pointerdown, pointerleave, foco e só então o clique.
    fireEvent.pointerDown(chart(), { clientX: 35 });
    fireEvent.pointerLeave(chart());
    fireEvent.focus(chart());
    expect(announcement()).toHaveTextContent('');
    fireEvent.click(chart(), { clientX: 35, detail: 1 });
    expect(announcement()).toHaveTextContent('');

    fireEvent.blur(chart());
    fireEvent.focus(chart());
    expect(announcement()).toHaveTextContent('Terça, 29/12');
  });

  it('announces the keyboard focus after a pointer gesture that never focused', () => {
    renderPanel();

    fireEvent.pointerDown(chart(), { clientX: 35 });
    fireEvent.pointerCancel(chart());
    fireEvent.focus(chart());

    expect(announcement()).toHaveTextContent('Terça, 29/12');
  });

  it('resumes from the keyboard day after the pointer leaves', () => {
    const { onSelectDay } = renderPanel();

    fireEvent.focus(chart());
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    fireEvent.pointerMove(chart(), { clientX: 35 });
    fireEvent.pointerLeave(chart());

    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Segunda, 28/12');
    expect(announcement()).toHaveTextContent('');
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    expect(announcement()).toHaveTextContent('Domingo, 27/12');
    fireEvent.keyDown(chart(), { key: 'Enter' });
    expect(onSelectDay).toHaveBeenLastCalledWith('2026-12-27');
  });

  it('forgets the keyboard day after a click', () => {
    renderPanel();

    fireEvent.focus(chart());
    fireEvent.keyDown(chart(), { key: 'ArrowLeft' });
    fireEvent.click(chart(), { clientX: 35, detail: 1 });
    fireEvent.pointerLeave(chart());

    expect(screen.queryByTestId('chart-tooltip')).toBeNull();
  });

  it('keeps the previous months on an empty month', () => {
    renderPanel({ records: [] });

    expect(
      screen.getByText('Nenhum plantão neste mês. As linhas mostram os meses anteriores.')
    ).toBeInTheDocument();
    expect(line('current')).toBeNull();
    expect(line('previous')).not.toBeNull();
    expect(line('average')).not.toBeNull();
    expect(chart().querySelectorAll('rect')).toHaveLength(0);
  });

  it('promises no lines when there is no previous month to draw', () => {
    renderPanel({ records: [], previous: [], average: null, averageMonths: 0 });

    expect(screen.getByText('Nenhum plantão neste mês.')).toBeInTheDocument();
    expect(screen.queryByText('Novembro')).toBeNull();
    expect(screen.queryByText(/Média de/)).toBeNull();
  });

  it('does not draw before being measured', () => {
    vi.unstubAllGlobals();
    renderPanel();

    expect(chart().querySelector('svg')).toBeNull();
  });
});
