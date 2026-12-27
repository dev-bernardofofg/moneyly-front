import type { IFlowNode, IPlacedLink, IPlacedNode } from '@/types/routes-accounts.type';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import {
  ACCOUNT_LABEL_SIZE,
  BILL_NAME_SEPARATOR,
  BILL_NODE_PREFIX,
  CHARACTER_WIDTH_RATIO,
  COMPACT_ACCOUNT_LABEL_SIZE,
  COMPACT_LABEL_SIZE,
  ELLIPSIS,
  HINT_CATEGORY_SHARE_PREFIX,
  HINT_INCOME_SHARE,
  HINT_SHARE_PREFIX,
  INCOME_CATEGORY_PREFIX,
  INCOME_NODE_ID,
  LABEL_SIZE,
  LINK_NAME_SEPARATOR,
  MIN_LABEL_CHARACTERS,
  OPEN_ACTION_LABEL,
  OPEN_MARK,
  PATH_SEPARATOR,
  SHORT_CURRENCY_PREFIX,
} from './money-flow.constant';
import { formatShare } from './money-flow.helpers';

export const visibleAmount = (cents: number, compact: boolean): string => {
  if (compact) return `${SHORT_CURRENCY_PREFIX}${FN_UTILS_NUMBERS.shortAmount(cents)}`;
  return FN_UTILS_NUMBERS.formatCurrency(cents);
};

// Só as contas escondem o valor: em Tudo e a do próprio nível.
export const isAccountName = (node: IFlowNode): boolean => !node.showAmount;

export const labelSizes = (node: IFlowNode, compact: boolean) => {
  let amount = LABEL_SIZE;
  let account = ACCOUNT_LABEL_SIZE;
  if (compact) {
    amount = COMPACT_LABEL_SIZE;
    account = COMPACT_ACCOUNT_LABEL_SIZE;
  }
  let name = amount;
  if (isAccountName(node)) name = account;
  return { name, amount };
};

// Largura estimada do rótulo inteiro: o SVG só dá a medida depois de desenhado.
export const textWidth = (node: IFlowNode, compact: boolean): number => {
  const sizes = labelSizes(node, compact);
  let length = node.name.length;
  if (node.opens) length += OPEN_MARK.length;
  const name = length * sizes.name * CHARACTER_WIDTH_RATIO;
  if (!node.showAmount) return name;
  const text = visibleAmount(node.amount, compact);
  return Math.max(name, text.length * sizes.amount * CHARACTER_WIDTH_RATIO);
};

// Na fatura, o mês ou o dia no fim é o que separa uma da outra: o corte é no nome do cartão.
const cutName = ({ id, name }: IFlowNode, room: number): string => {
  let tail = '';
  if (id.startsWith(BILL_NODE_PREFIX)) tail = name.slice(name.lastIndexOf(BILL_NAME_SEPARATOR));
  let head = room - tail.length - 1;
  if (head < 1) {
    tail = '';
    head = room - 1;
  }
  return `${name.slice(0, head).trimEnd()}${ELLIPSIS}${tail}`;
};

export const visibleName = (node: IPlacedNode, fontSize: number): string => {
  let mark = '';
  if (node.opens) mark = OPEN_MARK;
  const fits = Math.floor(node.labelWidth / (fontSize * CHARACTER_WIDTH_RATIO));
  const room = Math.max(MIN_LABEL_CHARACTERS, fits - mark.length);
  if (node.name.length <= room) return `${node.name}${mark}`;
  return `${cutName(node, room)}${mark}`;
};

// O nome acessível diz o mesmo que a tela: valor escondido não entra.
export const nodeName = (node: IPlacedNode): string => {
  let name = node.plainName;
  if (node.showAmount) name = `${name}, ${FN_UTILS_NUMBERS.formatCurrency(node.amount)}`;
  if (node.opens) return `${name}, ${OPEN_ACTION_LABEL}`;
  return name;
};

export const linkName = (link: IPlacedLink, from: IPlacedNode, to: IPlacedNode): string => {
  const amount = FN_UTILS_NUMBERS.formatCurrency(link.amount);
  return `${from.plainName}${LINK_NAME_SEPARATOR}${to.plainName}, ${amount}`;
};

const shareOrigin = ({ id, plainName }: IPlacedNode): string => {
  if (id === INCOME_NODE_ID) return HINT_INCOME_SHARE;
  if (id.startsWith(INCOME_CATEGORY_PREFIX)) return `${HINT_CATEGORY_SHARE_PREFIX} ${plainName}`;
  return `${HINT_SHARE_PREFIX} ${plainName}`;
};

export const linkHint = (link: IPlacedLink, from: IPlacedNode, to: IPlacedNode): string => {
  const path = `${from.plainName}${PATH_SEPARATOR}${to.plainName}`;
  const amount = FN_UTILS_NUMBERS.formatCurrency(link.amount);
  const share = `${formatShare(link.share)} ${shareOrigin(from)}`;
  return `${path}, ${amount}, ${share}`;
};
