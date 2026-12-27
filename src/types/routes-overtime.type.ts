import type { ReactNode } from 'react';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IBaseTableOptions } from '@/types/components-tables.type';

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

export interface IExportOvertimePdfParams {
  month: number;
  year: number;
  companyId?: string;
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
