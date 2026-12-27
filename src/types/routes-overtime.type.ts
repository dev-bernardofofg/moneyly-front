import type { ReactNode } from 'react';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { BaseTableOptions } from '@/types/components-tables.type';

export interface OvertimeCompanyTotals {
  name: string;
  hours: number;
  amount: number;
  count: number;
}

export interface OvertimeReportTotals {
  hours: number;
  amount: number;
  byCompany: OvertimeCompanyTotals[];
}

export interface OvertimeTotals {
  hours: number;
  amount: number;
}

export interface ExportOvertimePdfParams {
  month: number;
  year: number;
  companyId?: string;
  companyName?: string;
  ownerName?: string;
}

export interface OvertimeReportProps {
  records: OvertimeRecord[];
  month: number;
  year: number;
  ownerName?: string;
  companyName?: string;
  logoSrc: string;
  generatedAt: number;
}

export interface OvertimeTableProps extends BaseTableOptions {
  records: OvertimeRecord[];
  isLoading: boolean;
  /** Total do mês inteiro (todas as páginas), não só das linhas visíveis. */
  totals?: OvertimeTotals | null;
}

export interface MonthYear {
  month: number;
  year: number;
}

export interface OvertimeMonthNavigatorProps {
  monthYear: MonthYear;
  onChange: (next: MonthYear) => void;
}

export interface HeaderMockProps {
  title: string;
  showPeriod?: boolean;
  actions: ReactNode[];
  fabActions: { label: string; children: ReactNode }[];
}

export interface MenuMockProps {
  children?: ReactNode;
  onSelect?: () => void;
}
