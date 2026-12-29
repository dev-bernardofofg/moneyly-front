import type React from 'react';
import type { Account } from '@/api/generated/types/Account';
import type { DashboardBill } from '@/types/routes-dashboard.type';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { LucideIcon } from 'lucide-react';

export interface IBaseCardProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
  contentClassName?: string;
  footer?: React.ReactNode;
  headerAction?: React.ReactNode;
}

export interface IFreeBalanceSectionProps {
  forecast?: ForecastResponse;
  accounts?: Account[];
  accountsLoading?: boolean;
  accountsError?: boolean;
  today: string;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
  // Sem frescor nem ações: usado onde só o valor importa (onboarding).
  compact?: boolean;
  isPastPeriod?: boolean;
}

export interface IGaugeTick {
  index: number;
  filled: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface IFreeBalanceGaugeProps {
  fill: number;
  label: string;
  children: React.ReactNode;
}

export interface IFreeBalanceStatAction {
  label: string;
  href: string;
}

// Um número do rodapé do Saldo Livre. Sem valor, mostra a ação que falta para ter o número.
export interface IFreeBalanceStat {
  key: string;
  label: string;
  value: string | null;
  caption: string | null;
  action: IFreeBalanceStatAction | null;
}

export type PreviousBalance = NonNullable<ForecastResponse['freeBalance']['previous']>;

export type DeltaFlow = 'income' | 'expense';

export interface IDeltaPill {
  direction: 'up' | 'down';
  tone: 'good' | 'bad';
  text: string;
}

export interface IDeltaPillProps {
  pill: IDeltaPill;
}

export interface ISectionProps {
  Icon?: LucideIcon;
  title: string;
  children: React.ReactNode;
  className?: string;
  classNameHeader?: string;
  classNameContent?: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  action?: React.ReactNode;
}

export interface IBillPaymentUndo {
  // Vai no aviso: com várias faturas, o "Desfazer" precisa dizer de qual é.
  billName: string;
  onOffered: () => void;
}

export interface IBillPaymentActionInput {
  // Só quem não tem outro "Desfazer" na tela passa isto.
  undo?: IBillPaymentUndo;
}

export interface ISentPayment {
  id: string;
  dueDate?: string;
  submittedAt: number;
}

export interface IPaymentOutcome {
  isPaid: boolean;
  isMarked: boolean;
  isUnmarked: boolean;
}

export interface IBillPaymentStatusProps {
  bill: Pick<DashboardBill, 'accountId' | 'dueDate' | 'payment' | 'total'>;
  predicted?: number;
  disabled?: boolean;
  onMark?: () => void;
}

export interface ICompositionSegment {
  key: 'free' | 'recurring' | 'cards';
  label: string;
  value: number;
  color: string;
}

export interface IFreeBalanceBreakdownProps {
  forecast: ForecastResponse;
  // Na janela o cálculo já vem aberto.
  alwaysOpen?: boolean;
}

export interface IFreeBalanceBreakdownDialogProps {
  forecast: ForecastResponse;
  className?: string;
}

export interface IBreakdownLineProps {
  label: string;
  value: number;
  sign: '+' | '−';
  note?: string;
}

export interface ICompositionBarProps {
  forecast: ForecastResponse;
}

export interface IForecastOverrides {
  components?: Partial<ForecastResponse['freeBalance']['components']>;
  total?: number;
  confidence?: ForecastResponse['freeBalance']['confidence'];
  informedBills?: ForecastResponse['freeBalance']['informedBills'];
}

export interface IRankedCategory {
  key: string;
  name: string;
  amount: number;
}

export interface IBlockBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IBlockRect extends IBlockBox {
  key: string;
  labelled: boolean;
}

export interface ICategoryBlock extends IBlockRect {
  name: string;
  amount: string;
  label: string;
  tone: string;
  // Só com a cor da categoria: a mistura não tem classe.
  fill?: string;
}

export interface IBlockPaint {
  tone: string;
  fill?: string;
}

export interface IBlockPaintInput {
  rank: number;
  color?: string;
}

export interface IBlockStyle {
  color?: string;
  // Caixa que preenche o pai: o rótulo é decidido só em px.
  isFluid?: boolean;
}

// Total do período e o que os blocos somam a mais que ele.
export interface ISpentSummary {
  total: string;
  refund: string | null;
}

export interface ICategoryBlocksProps {
  ranking: IRankedCategory[];
  label: string;
  // Tons pela cor da categoria, no lugar dos tons da marca.
  color?: string;
  // Ocupa a altura do pai, sem proporção fixa.
  isFluid?: boolean;
}
