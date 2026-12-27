import type {
  FlowLabelSide,
  IFlowNode,
  IPlacedLink,
  IPlacedNode,
} from '@/types/routes-accounts.type';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import {
  ACCOUNT_LABEL_SIZE,
  BILL_NAME_SEPARATOR,
  BILL_NODE_PREFIX,
  CENTS_IN_REAL,
  CHARACTER_WIDTH_RATIO,
  COMPACT_ACCOUNT_LABEL_SIZE,
  COMPACT_LABEL_SIZE,
  ELLIPSIS,
  LABEL_SIZE,
  LINK_NAME_SEPARATOR,
  MIN_LABEL_CHARACTERS,
  OPEN_ACTION_LABEL,
  OPEN_MARK,
  PATH_SEPARATOR,
  REMOVED_SUFFIX,
  SHORT_CURRENCY_PREFIX,
} from './money-flow.constant';
import { formatShare } from './money-flow.helpers';
import { splitRemoved } from './money-flow-parts.helpers';

export const visibleAmount = (cents: number, compact: boolean): string => {
  // Abaixo de R$ 1 o valor curto arredonda para "R$ 0".
  if (compact && Math.abs(cents) >= CENTS_IN_REAL) {
    return `${SHORT_CURRENCY_PREFIX}${FN_UTILS_NUMBERS.shortAmount(cents)}`;
  }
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

// Ao lado da barra, ou num gráfico estreito, o nome e "(removida)" não cabem na mesma linha.
export const hasRemovedLine = (node: IFlowNode, side: FlowLabelSide, compact: boolean): boolean => {
  if (side === 'above' && !compact) return false;
  return splitRemoved(node.name).isRemoved;
};

const firstLine = (node: IFlowNode, side: FlowLabelSide, compact: boolean): string => {
  if (hasRemovedLine(node, side, compact)) return splitRemoved(node.name).base;
  return node.name;
};

// Largura estimada do rótulo sobre a barra: o SVG só dá a medida depois de desenhado.
export const textWidth = (node: IFlowNode, compact: boolean): number => {
  const sizes = labelSizes(node, compact);
  let length = firstLine(node, 'above', compact).length;
  if (node.opens) length += OPEN_MARK.length;
  const lines = [length * sizes.name];
  if (hasRemovedLine(node, 'above', compact)) lines.push(REMOVED_SUFFIX.length * sizes.amount);
  if (node.showAmount) lines.push(visibleAmount(node.amount, compact).length * sizes.amount);
  return Math.max(...lines) * CHARACTER_WIDTH_RATIO;
};

// O fim que não se perde: na fatura, o mês ou o dia que separa uma da outra; na conta, "(removida)".
const tailOf = (id: string, name: string): string => {
  if (id.startsWith(BILL_NODE_PREFIX)) return name.slice(name.lastIndexOf(BILL_NAME_SEPARATOR));
  return name.slice(splitRemoved(name).base.length);
};

const cutName = (id: string, name: string, room: number): string => {
  let tail = tailOf(id, name);
  let head = room - tail.length - 1;
  if (head < 1) {
    tail = '';
    head = room - 1;
  }
  return `${name.slice(0, head).trimEnd()}${ELLIPSIS}${tail}`;
};

export const visibleName = (node: IPlacedNode, fontSize: number, compact: boolean): string => {
  const name = firstLine(node, node.labelSide, compact);
  let mark = '';
  if (node.opens) mark = OPEN_MARK;
  const fits = Math.floor(node.labelWidth / (fontSize * CHARACTER_WIDTH_RATIO));
  const room = Math.max(MIN_LABEL_CHARACTERS, fits - mark.length);
  if (name.length <= room) return `${name}${mark}`;
  return `${cutName(node.id, name, room)}${mark}`;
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

export const linkHint = (link: IPlacedLink, from: IPlacedNode, to: IPlacedNode): string => {
  const path = `${from.plainName}${PATH_SEPARATOR}${to.plainName}`;
  const amount = FN_UTILS_NUMBERS.formatCurrency(link.amount);
  const share = `${formatShare(link.share)} ${link.shareOf}`;
  return `${path}, ${amount}, ${share}`;
};
