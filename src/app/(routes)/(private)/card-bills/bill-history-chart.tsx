'use client';

import { EvilBarChart } from '@/components/evilcharts/charts/bar-chart';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { BillHistoryChartProps } from '@/types/routes-card-bills.type';
import {
  FORECAST_NOTE,
  HISTORY_CHART_CONFIG,
  SITUATION_LABEL,
  Y_AXIS_WIDTH,
} from './card-bills.constant';
import { billSituation, columnLabel, toChartRows } from './card-bills.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const BillHistoryChart = ({ bills, loading = false }: BillHistoryChartProps) => (
  <div className="space-y-2">
    {/* Os mesmos números estão na tabela logo abaixo, para leitor de tela. */}
    <div className="h-64">
      <EvilBarChart
        data={toChartRows(bills)}
        chartConfig={HISTORY_CHART_CONFIG}
        xDataKey="name"
        ariaLabel="Total de cada fatura, parcelado e demais compras"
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
            <td>{SITUATION_LABEL[billSituation(bill)]}</td>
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
