import { CENTS_IN_REAL, SHORT_CURRENCY_PREFIX } from '@/constants/chart.constant';
import { charactersIn, cutText, estimateTextWidth, visibleAmount } from '@/lib/chart';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  IRiverBlockName,
  IRiverBlockText,
  IRiverBlockTextInput,
  IRiverHeader,
  IRiverHeaderInput,
  IRiverHeaderNeedInput,
  IRiverPeriod,
  IRiverPeriodNameInput,
  IRiverRibbonName,
} from '@/types/routes-insights.type';
import {
  AMOUNT_WIDTH_RATIO,
  BLOCK_TEXT_LEFT,
  BLOCK_TEXT_RIGHT,
  BLOCK_TEXT_SIZE,
  COMPACT_BLOCK_TEXT_LEFT,
  COMPACT_BLOCK_TEXT_SIZE,
  DAY_MONTH_PATTERN,
  HEADER_CLEARANCE,
  HEADER_SIZES,
  LABEL_MIN_HEIGHT,
  MIN_NAME_CHARACTERS,
  NARROW_HEADER_SIZES,
  REAIS_PER_THOUSAND,
  SELECTED_WORD,
  SHORT_NAME_LENGTH,
  VALUE_MIN_HEIGHT,
} from './insights.constant';

export const blockText = (input: IRiverBlockTextInput): IRiverBlockText => {
  const { name, amount, width, height, compact } = input;
  if (height < LABEL_MIN_HEIGHT) return { label: null, value: null };
  const short = FN_UTILS_NUMBERS.shortAmount(amount);

  if (compact) {
    const room = width - COMPACT_BLOCK_TEXT_LEFT - BLOCK_TEXT_RIGHT;
    const label = cutText(name, charactersIn(room, COMPACT_BLOCK_TEXT_SIZE));
    if (height < VALUE_MIN_HEIGHT) return { label, value: null };
    return { label, value: short };
  }

  // Nome e valor na mesma linha: o nome fica com o que o valor deixar.
  const valueWidth = estimateTextWidth(short, BLOCK_TEXT_SIZE, AMOUNT_WIDTH_RATIO);
  const room = width - BLOCK_TEXT_LEFT - valueWidth - BLOCK_TEXT_RIGHT * 2;
  const characters = charactersIn(room, BLOCK_TEXT_SIZE);
  if (characters < MIN_NAME_CHARACTERS) return { label: null, value: short };
  return { label: cutText(name, characters), value: short };
};

// Da forma mais completa para a mais curta: a primeira que couber é a escrita.
const amountForms = (cents: number, compact: boolean): string[] => {
  const short = FN_UTILS_NUMBERS.shortAmount(cents);
  const forms = [visibleAmount(cents, compact), `${SHORT_CURRENCY_PREFIX}${short}`, short];
  const reais = cents / CENTS_IN_REAL;
  if (reais >= REAIS_PER_THOUSAND) {
    forms.push(`${Math.round(reais / REAIS_PER_THOUSAND)} mil`);
  }
  return forms;
};

// A forma mais curta, sem casa decimal: "191 mil".
export const roundedAmount = (cents: number): string => {
  const forms = amountForms(cents, true);
  return forms[forms.length - 1];
};

const statusDay = (period: IRiverPeriod): string => {
  if (!period.dataThrough) return '';
  return FN_UTILS_DATE.formatInBusinessTZ(period.dataThrough, DAY_MONTH_PATTERN);
};

const statusText = (period: IRiverPeriod): string | null => {
  if (period.status === 'open') return 'aberto';
  if (period.status === 'partial') return 'incompleto';
  if (period.status === 'late') return `dados até ${statusDay(period)}`;
  return null;
};

// O status é sempre escrito: encurta ou quebra em duas linhas.
const statusLines = (period: IRiverPeriod, fits: (text: string) => boolean): string[] => {
  const full = statusText(period);
  if (!full) return [];
  if (fits(full)) return [full];
  if (period.status === 'partial') return ['parcial'];
  if (period.status !== 'late') return [full];
  if (fits('dados até')) return ['dados até', statusDay(period)];
  return ['até', statusDay(period)];
};

const headerSizes = (wide: boolean) => {
  if (wide) return HEADER_SIZES;
  return NARROW_HEADER_SIZES;
};

export const headerNeed = ({ period, wide, compact }: IRiverHeaderNeedInput): number => {
  const sizes = headerSizes(wide);
  const [amount] = amountForms(period.total, compact);
  const widths = [
    estimateTextWidth(period.name, sizes.name),
    estimateTextWidth(amount, sizes.amount, AMOUNT_WIDTH_RATIO),
  ];
  const status = statusText(period);
  if (status) widths.push(estimateTextWidth(status, sizes.status));
  return Math.ceil(Math.max(...widths)) + HEADER_CLEARANCE;
};

export const periodHeader = (input: IRiverHeaderInput): IRiverHeader => {
  const { period, wide, compact } = input;
  const sizes = headerSizes(wide);
  const room = input.room - HEADER_CLEARANCE;
  const nameFits = (text: string) => estimateTextWidth(text, sizes.name) <= room;
  const amountFits = (text: string) =>
    estimateTextWidth(text, sizes.amount, AMOUNT_WIDTH_RATIO) <= room;
  const statusFits = (text: string) => estimateTextWidth(text, sizes.status) <= room;

  let name = period.name;
  if (!nameFits(name)) name = name.slice(0, SHORT_NAME_LENGTH);

  const forms = amountForms(period.total, compact);
  const fitting = forms.find(amountFits);
  // Coluna mínima com valor enorme: "123" em cima, "mil" embaixo.
  let amount = forms[forms.length - 1].split(' ');
  if (fitting) amount = [fitting];

  return {
    name: { text: name, size: sizes.name },
    amount: amount.map((text) => ({ text, size: sizes.amount })),
    status: statusLines(period, statusFits).map((text) => ({ text, size: sizes.status })),
  };
};

export const periodName = ({ period, selected }: IRiverPeriodNameInput): string => {
  const parts = [period.name, FN_UTILS_NUMBERS.formatCurrency(period.total)];
  const status = statusText(period);
  if (status) parts.push(status);
  if (selected) parts.push(SELECTED_WORD);
  return parts.join(', ');
};

export const blockName = ({ series, period, cents }: IRiverBlockName): string =>
  `${series}, ${period}, ${FN_UTILS_NUMBERS.formatCurrency(cents)}`;

export const ribbonName = ({ series, from, to }: IRiverRibbonName): string =>
  `${series}, de ${from} para ${to}`;
