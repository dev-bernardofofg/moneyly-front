import type { ICategoryStyle } from '@/types/routes-transactions.type';
import type { TransactionListItem } from '@/api/generated';
import {
  Car,
  Ellipsis,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  Laptop,
  ReceiptText,
  Shirt,
  ShoppingBag,
  Siren,
  Tag,
  Ticket,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';

const NEUTRAL = 'hsl(var(--muted-foreground))';
const INCOME = 'hsl(var(--income-strong))';

export const DEFAULT_CATEGORY_STYLE: ICategoryStyle = { Icon: Tag, color: NEUTRAL };

// Pelo nome: as categorias globais têm nome fixo e a API não manda cor nem ícone.
export const CATEGORY_STYLES = new Map<string, ICategoryStyle>([
  ['Contas', { Icon: ReceiptText, color: 'var(--series-1)' }],
  ['Pessoas', { Icon: Users, color: 'var(--series-2)' }],
  ['Alimentação', { Icon: Utensils, color: 'var(--series-3)' }],
  ['Transporte', { Icon: Car, color: 'var(--series-4)' }],
  ['Investimentos', { Icon: TrendingUp, color: 'var(--series-5)' }],
  ['Lazer', { Icon: Ticket, color: 'var(--series-6)' }],
  ['Salário', { Icon: Wallet, color: INCOME }],
  ['Freelance', { Icon: Laptop, color: INCOME }],
  ['Recebido', { Icon: HandCoins, color: INCOME }],
  ['Compras', { Icon: ShoppingBag, color: NEUTRAL }],
  ['Educação', { Icon: GraduationCap, color: NEUTRAL }],
  ['Emergências', { Icon: Siren, color: NEUTRAL }],
  ['Moradia', { Icon: House, color: NEUTRAL }],
  ['Outros', { Icon: Ellipsis, color: NEUTRAL }],
  ['Presentes', { Icon: Gift, color: NEUTRAL }],
  ['Saúde', { Icon: HeartPulse, color: NEUTRAL }],
  ['Vestuário', { Icon: Shirt, color: NEUTRAL }],
]);

export const PAYMENT_METHOD_LABELS: Record<
  NonNullable<TransactionListItem['paymentMethod']>,
  string
> = {
  pix: 'Pix',
  debit: 'Débito',
  boleto: 'Boleto',
  refund: 'Estorno',
};

export const NO_CATEGORY_LABEL = 'Nenhuma categoria';
export const UNKNOWN_ACCOUNT_NAME = '—';
export const DAY_PATTERN = 'd MMM';
export const VISIBLE_TAGS = 2;
