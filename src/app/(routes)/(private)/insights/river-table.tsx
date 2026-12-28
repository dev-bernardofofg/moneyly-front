'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IRiverTableProps } from '@/types/routes-insights.type';
import { ChevronDown } from 'lucide-react';
import { DAY_MONTH_PATTERN, TABLE_LABEL } from './insights.constant';

export const RiverTable = ({ history }: IRiverTableProps) => (
  <details className="group text-sm">
    <summary className="text-muted-foreground focus-visible:outline-ring flex min-h-11 cursor-pointer list-none items-center gap-1 text-xs font-medium focus-visible:outline-2 md:min-h-8">
      Ver em tabela
      <ChevronDown
        className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        aria-hidden
      />
    </summary>
    <Table aria-label={TABLE_LABEL} className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead>Período</TableHead>
          <TableHead className="text-right">Entradas</TableHead>
          <TableHead className="text-right">Gastos</TableHead>
          <TableHead className="text-right">Previsto</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {history.map((item) => (
          <TableRow key={item.periodId} className={cn(item.isSelected && 'font-semibold')}>
            <TableCell>
              {FN_UTILS_DATE.formatInBusinessTZ(item.startDate, DAY_MONTH_PATTERN)} a{' '}
              {FN_UTILS_DATE.formatLastDay(item.endDate, DAY_MONTH_PATTERN)}
            </TableCell>
            <TableCell className="text-right">
              {FN_UTILS_NUMBERS.formatCurrency(item.income)}
            </TableCell>
            <TableCell className="text-right">
              {FN_UTILS_NUMBERS.formatCurrency(item.expense)}
            </TableCell>
            <TableCell className="text-right">
              {FN_UTILS_NUMBERS.formatCurrency(item.projectedExpense)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </details>
);
