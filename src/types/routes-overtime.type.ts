import type { ReactNode, Ref } from 'react';
import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IDeltaPill } from '@/types/components-cards.type';
import type { IBaseTableOptions } from '@/types/components-tables.type';
import type { IElementSize } from '@/types/hooks.type';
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
  isRetrying: boolean;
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
  totals: IOvertimeTotals;
  totalLabel: string;
  companies: Company[] | null;
  pickedDay: string | null;
  emptyState: ReactNode;
  onRemove: (id: string) => void;
  onRowRemoved: () => void;
}

export interface IShiftActionsProps {
  record: OvertimeRecord;
  companyName: string;
  className?: string;
  onEdit?: (id: string) => void;
  onRemove: (id: string) => void;
}

export interface IActedShift {
  id: string;
  day: string;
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
  onHoldDay: () => void;
}

export interface IOvertimeMonthNavigatorProps {
  monthYear: IMonthYear;
  onChange: (next: IMonthYear) => void;
}

export interface IFabActionMock {
  label: string;
  dialogTitle?: string;
  dialogDescription?: string;
  children: ReactNode;
}

export interface IHeaderMockProps {
  title: string;
  showPeriod?: boolean;
  navigatorSlot?: ReactNode;
  actions: ReactNode[];
  fabActions: IFabActionMock[];
}

export interface IMenuMockProps {
  children?: ReactNode;
  onSelect?: () => void;
}

export interface IRhythmData {
  viewed: IMonthYear;
  records: OvertimeRecord[];
  previous: OvertimeRecord[];
  // Minutos somados dia a dia, 31 posições.
  average: number[] | null;
  averageMonths: number;
  today: string;
}

export interface IChartDayInput extends IRhythmData {
  day: number;
}

export interface IChartScale {
  top: number;
  step: number;
}

export interface ILinePathInput {
  values: number[];
  until: number;
  x: (day: number) => number;
  y: (minutes: number) => number;
}

export interface IChartFrameInput {
  data: IRhythmData;
  size: IElementSize;
}

export interface IChartBar {
  id: string;
  day: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IChartFrame {
  days: number;
  slot: number;
  // Até onde vai a linha do mês visto: hoje no mês corrente.
  lastDay: number;
  current: number[];
  previous: number[] | null;
  average: number[] | null;
  ticks: number[];
  labelDays: number[];
  bars: IChartBar[];
  lineBottom: number;
  barBottom: number;
  x: (day: number) => number;
  y: (minutes: number) => number;
}

export interface IChartCursor {
  day: number;
  // Só o teclado anuncia: o ponteiro passando dispararia um anúncio por dia.
  isSpoken: boolean;
}

export interface IRhythmDrawingProps {
  data: IRhythmData;
  frame: IChartFrame;
  size: IElementSize;
  selectedDay: string;
  cursorDay: number | null;
}

export interface IRhythmTooltipProps {
  text: string;
  at: number;
  chartWidth: number;
}

export interface IChartLegendItem {
  label: string;
  width: number;
  dash?: string;
  stroke: string;
}

export interface IRhythmChartProps {
  data: IRhythmData;
  selectedDay: string;
  onSelectDay: (day: string) => void;
}

export interface IRhythmPanelProps extends IRhythmChartProps {
  swapKey: string;
}

export interface IShiftFixtureInput {
  day: string;
  hours: number;
  companyId?: string;
}

export type OvertimeView = 'rhythm' | 'list';

export interface IOvertimeToolbarProps {
  monthYear: IMonthYear;
  onChangeMonth: (next: IMonthYear) => void;
  // A partir de 768 px o navegador de mês fica no cabeçalho, não nesta barra.
  isMobile: boolean;
  summary: IOvertimeListSummary | null;
  companyName: string | null;
  onClearCompany: () => void;
  // null enquanto o histórico não carregou.
  count: number | null;
  tabsRef: Ref<HTMLDivElement>;
}

export interface IOvertimeListSummary {
  totals: string;
  salaryMonth: string;
}

export interface IOvertimeExportActionsProps {
  isExportingPdf: boolean;
  onPdf: () => void;
  onCsv: () => void;
}

export interface IUseOvertimeExportInput {
  monthYear: IMonthYear;
  companyId: string | null;
  companyName?: string;
}

export interface IOvertimeRhythmViewProps {
  monthYear: IMonthYear;
  today: string;
  isMobile: boolean;
  scopedRecords: OvertimeRecord[];
  records: OvertimeRecord[];
  history: IMonthData[];
  slices: ICompanySlice[];
  companies: Company[] | null;
  companyId: string | null;
  companyName: string | null;
  selectedDay: string;
  nextPayment: INextPayment | null;
  isForecastLoading: boolean;
  onSelectMonth: (next: IMonthYear) => void;
  onToggleCompany: (companyId: string) => void;
  onPickDay: (day: string) => void;
  onRemove: (id: string) => void;
  onSeeList: () => void;
  onHoldDay: () => void;
}

export interface IMutationOptionsMock {
  mutation: IMutationSuccessMock;
}

export interface IMutationSuccessMock {
  onSuccess: (data?: unknown, variables?: IMutationIdMock) => void;
}

export interface IMutationIdMock {
  id: string;
}

export interface IOvertimeHeaderProps extends IOvertimeExportActionsProps {
  monthYear: IMonthYear;
  onChangeMonth: (next: IMonthYear) => void;
  onCompanyRemoved: (id: string) => void;
}

export interface ICompaniesManagerProps {
  onRemoved?: (id: string) => void;
}

export interface IOvertimeEmptyMonthProps {
  monthYear: IMonthYear;
}
