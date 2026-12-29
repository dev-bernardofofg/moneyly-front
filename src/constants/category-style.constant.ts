import type { ICategoryStyle } from '@/types/lib.type';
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
  ['Compras', { Icon: ShoppingBag, color: 'var(--series-4)' }],
  ['Educação', { Icon: GraduationCap, color: 'var(--series-1)' }],
  ['Emergências', { Icon: Siren, color: NEUTRAL }],
  ['Moradia', { Icon: House, color: 'var(--series-2)' }],
  ['Outros', { Icon: Ellipsis, color: NEUTRAL }],
  ['Presentes', { Icon: Gift, color: 'var(--series-3)' }],
  ['Saúde', { Icon: HeartPulse, color: 'var(--series-5)' }],
  ['Vestuário', { Icon: Shirt, color: 'var(--series-6)' }],
]);
