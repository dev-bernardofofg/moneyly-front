'use client';

import { EvilBarChart } from '@/components/evilcharts/charts/bar-chart';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { BillHistoryChartProps } from '@/types/routes-card-bills.type';
import {
  FORECAST_NOTE,
  HISTORY_CHART_CONFIG,
  STATUS_LABEL,
  Y_AXIS_WIDTH,
} from './card-bills.constant';
import { columnLabel, toChartRows } from './card-bills.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const BillHistoryChart = ({ bills, loading = false }: BillHistoryChartProps) => (
  <div className="space-y-2">
    {/* O gráfico é só visual: os mesmos números estão na tabela logo abaixo, para leitor de tela. */}
    <div className="h-64" aria-hidden>
      <EvilBarChart
        data={toChartRows(bills)}
        chartConfig={HISTORY_CHART_CONFIG}
        xDataKey="name"
        stackType="stacked"
        legendAlign="left"
        legendVariant="circle"
        showHoverBounds
        isLoading={loading}
        tooltipValueFormatter={(value) => money(Number(value))}
        yAxisProps={{
          tickFormatter: (value: number | string) => money(Number(value)),
          width: Y_AXIS_WIDTH,
        }}
        className="size-full"
      />
    </div>
    <table className="sr-only">
      <caption>Total de cada fatura</caption>
      <thead>
        <tr>
          <th scope="col">Fatura</th>
          <th scope="col">Situação</th>
          <th scope="col">Total</th>
          <th scope="col">Parcelado</th>
          <th scope="col">Demais compras</th>
        </tr>
      </thead>
      <tbody>
        {bills.map((bill) => (
          <tr key={bill.dueDate}>
            <th scope="row">{columnLabel(bill)}</th>
            <td>{STATUS_LABEL[bill.status]}</td>
            <td>{money(bill.total)}</td>
            <td>{money(bill.installments)}</td>
            <td>{money(bill.other)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="text-xs text-muted-foreground">{FORECAST_NOTE}</p>
  </div>
);
