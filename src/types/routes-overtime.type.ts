import type { ReactNode } from 'react';
import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IDeltaPill } from '@/types/components-cards.type';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import type { NextPayment } from '@/types/routes-dashboard.type';

export interface IOvertimeCompanyTotals {
  name: string;
  hours: number;
  amount: number;
  count: number;
}

export interface IOvertimeReportTotals {
  hours: number;
  amount: number;
  byCompany: IOvertimeCompanyTotals[];
}

export interface IOvertimeTotals {
  hours: number;
  amount: number;
}

export interface IOvertimeRecordsParams {
  month?: number;
  year?: number;
  companyId?: string;
}

export interface IExportOvertimeCsvParams extends IOvertimeRecordsParams {
  month: number;
  year: number;
}

export interface IOvertimeRecordsState {
  records: OvertimeRecord[] | null;
  isLoading: boolean;
  hasError: boolean;
  retry: () => void;
}

export interface IExportOvertimePdfParams extends IExportOvertimeCsvParams {
  companyName?: string;
  ownerName?: string;
}

export interface IOvertimeReportProps {
  records: OvertimeRecord[];
  month: number;
  year: number;
  ownerName?: string;
  companyName?: string;
  logoSrc: string;
  generatedAt: number;
}

export interface IOvertimeTableProps extends IBaseTableOptions {
  records: OvertimeRecord[];
  isLoading: boolean;
  /** Total do mês inteiro (todas as páginas), não só das linhas visíveis. */
  totals?: IOvertimeTotals | null;
}

export interface IMonthYear {
  month: number;
  year: number;
}

export interface IMonthData {
  monthYear: IMonthYear;
  records: OvertimeRecord[];
}

export interface ICompanySlice {
  companyId: string;
  name: string;
  isRemoved: boolean;
  minutes: number;
  amount: number;
}

export interface IGaugeSummary {
  fill: number;
  caption: string | null;
}

export interface IGaugeSummaryInput {
  records: OvertimeRecord[];
  viewed: IMonthYear;
}

export interface IComparison {
  pill: IDeltaPill | null;
  note: string | null;
}

export interface IAverage {
  minutes: number;
  months: number;
}

export interface IMonthViewInput {
  viewed: IMonthYear;
  records: OvertimeRecord[];
  today: string;
}

export interface IShiftDay {
  day: string;
  dayNumber: number;
  minutes: number;
  count: number;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
  isFuture: boolean;
}

export interface IShiftMonth {
  // A semana começa na segunda.
  leadingBlanks: number;
  days: IShiftDay[];
}

export interface IPageOfDayInput {
  records: OvertimeRecord[];
  day: string;
  limit: number;
}

export type INextPayment = NextPayment;

export interface IPaymentInput {
  viewed: IMonthYear;
  nextPayment: INextPayment | null;
  today: string;
}

export type PaymentNote =
  | {
      kind: 'next';
      date: string;
      daysLeft: number;
      salary: number;
      overtime: number;
      total: number;
    }
  | { kind: 'entry'; hasEntered: boolean; salaryMonth: number };

export interface IOvertimeGaugePanelProps {
  swapKey: string;
  amount: number;
  minutes: number;
  days: number;
  summary: IGaugeSummary;
  comparison: IComparison;
  children?: ReactNode;
}

export interface ICompanyBlocksProps {
  slices: ICompanySlice[];
  selectedId: string | null;
  onToggle: (companyId: string) => void;
}

export interface IPaymentNoteCardProps {
  note: PaymentNote;
  monthYear: IMonthYear;
  amount: number;
  companyName: string | null;
  isLoading: boolean;
}

export interface IMonthColumnsPanelProps {
  history: IMonthData[];
  viewed: IMonthYear;
  average: IAverage | null;
  onSelect: (monthYear: IMonthYear) => void;
}

export interface IShiftCalendarPanelProps {
  swapKey: string;
  month: IShiftMonth;
  selectedDay: string;
  onSelectDay: (day: string) => void;
}

export interface IDayPanelProps {
  swapKey: string;
  day: IShiftDay;
  records: OvertimeRecord[];
  companies: Company[] | null;
  onRemove: (id: string) => void;
  onSeeList: () => void;
}

export interface IOvertimeMonthNavigatorProps {
  monthYear: IMonthYear;
  onChange: (next: IMonthYear) => void;
}

export interface IHeaderMockProps {
  title: string;
  showPeriod?: boolean;
  actions: ReactNode[];
  fabActions: { label: string; children: ReactNode }[];
}

export interface IMenuMockProps {
  children?: ReactNode;
  onSelect?: () => void;
}
