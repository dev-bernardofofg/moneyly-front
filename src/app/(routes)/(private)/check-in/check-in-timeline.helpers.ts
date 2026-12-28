import type { Account } from '@/api/generated/types/Account';
import type {
  ICheckInFile,
  ICheckInTimelineRow,
  ITimelineBox,
  ITimelineColumn,
  ITimelineGap,
  ITimelineInput,
  ITimelineSpan,
  ITimelineTick,
} from '@/types/routes-check-in.type';
import { FN_UTILS_DATE } from '@/lib/date';
import { differenceInCalendarDays, getDaysInMonth, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CHECKING_MIN_GAP_DAYS,
  COLUMN_GROWTH,
  COLUMN_MIN_HEIGHT,
  GAP_DAY_PATTERN,
  TICK_DAYS,
  TICK_MIN_DAYS_FROM_TODAY,
  TICK_PATTERN,
  TIMELINE_DAYS,
} from './check-in-timeline.constant';
import { EXCLUDED_FROM_SUMMARY } from './check-in.constant';
import { accountIdOf } from './check-in.helpers';

const daysBetween = (from: string, to: string) =>
  differenceInCalendarDays(parseISO(to), parseISO(from));

const isPresent = <T>(value: T | null): value is T => value !== null;

export const dayOrNull = (instant: string | null) => {
  if (!instant) return null;
  return FN_UTILS_DATE.businessDay(instant);
};

const shortDay = (instant: string) => FN_UTILS_DATE.formatInBusinessTZ(instant, GAP_DAY_PATTERN);

export const timelineWindow = (today: string): ITimelineSpan => ({
  from: FN_UTILS_DATE.addDays(today, 1 - TIMELINE_DAYS),
  through: today,
});

// Recorta na janela; o que fica todo fora dela não é desenhado.
export const toBox = (span: ITimelineSpan, window: ITimelineSpan): ITimelineBox | null => {
  let { from, through } = span;
  if (from < window.from) from = window.from;
  if (through > window.through) through = window.through;
  if (from > through) return null;

  return {
    left: (daysBetween(window.from, from) / TIMELINE_DAYS) * 100,
    width: ((daysBetween(from, through) + 1) / TIMELINE_DAYS) * 100,
  };
};

const tickLabel = (day: string) =>
  FN_UTILS_DATE.formatInBusinessTZ(FN_UTILS_DATE.startOfBusinessDayISO(day), TICK_PATTERN, ptBR);

export const timelineTicks = (window: ITimelineSpan): ITimelineTick[] => {
  const ticks: ITimelineTick[] = [];
  for (let day = window.from; day <= window.through; day = FN_UTILS_DATE.addDays(day, 1)) {
    if (!TICK_DAYS.includes(day.slice(-2))) continue;
    // A janela termina hoje.
    if (daysBetween(day, window.through) < TICK_MIN_DAYS_FROM_TODAY) continue;
    const left = (daysBetween(window.from, day) / TIMELINE_DAYS) * 100;
    ticks.push({ day, label: tickLabel(day), left });
  }
  return ticks;
};

// Mesma regra do back: fechamento maior que o mês cai no último dia dele.
const closingIn = (monthStart: string, closingDay: number) => {
  const day = Math.min(closingDay, getDaysInMonth(parseISO(monthStart)));
  return FN_UTILS_DATE.addDays(monthStart, day - 1);
};

export const lastClosing = (closingDay: number, today: string): string => {
  const monthStart = `${today.slice(0, 7)}-01`;
  const closing = closingIn(monthStart, closingDay);
  if (closing <= today) return closing;
  return closingIn(FN_UTILS_DATE.addMonths(monthStart, -1), closingDay);
};

// Recebe o dia já convertido: com arquivo no lote, vale a cobertura de antes e não a da conta.
const gapSince = (account: Account, covered: string | null, today: string): ITimelineGap | null => {
  if (covered === null) return { kind: 'never', span: null, label: 'nunca enviado' };

  const from = FN_UTILS_DATE.addDays(covered, 1);
  const untilToday = { from, through: today };

  if (account.type !== 'credit_card') {
    const days = daysBetween(covered, today);
    if (days < CHECKING_MIN_GAP_DAYS) return null;
    return { kind: 'days', span: untilToday, label: `faltam ${days} dias` };
  }

  if (account.closingDay === null) {
    if (account.freshness === 'fresh') return null;
    return { kind: 'late', span: untilToday, label: 'fatura atrasada' };
  }

  const closing = lastClosing(account.closingDay, today);
  const through = FN_UTILS_DATE.addDays(closing, -1);
  if (covered >= through) return null;
  const label = `fatura fechou em ${FN_UTILS_DATE.formatDay(closing, GAP_DAY_PATTERN)}`;
  return { kind: 'bill', span: { from, through }, label };
};

export const accountGap = (account: Account, today: string): ITimelineGap | null =>
  gapSince(account, dayOrNull(account.dataThrough), today);

const fileStart = (file: ICheckInFile, through: string) => {
  const { from, bill, items } = file.preview!;
  if (from) return FN_UTILS_DATE.businessDay(from);
  // Um mês antes do fechamento (dia seguinte ao fim): contar do fim erra em mês curto.
  if (bill) return FN_UTILS_DATE.addMonths(FN_UTILS_DATE.addDays(through, 1), -1);

  const days = items.map((item) => FN_UTILS_DATE.businessDay(item.date)).sort();
  if (days.length === 0) return through;
  return days[0]!;
};

// Dias que o arquivo acrescenta à cobertura da conta.
export const fileSpan = (file: ICheckInFile): ITimelineSpan | null => {
  if (!file.preview) return null;

  const through = FN_UTILS_DATE.businessDay(file.preview.through);
  let from = fileStart(file, through);
  if (file.coveredBefore !== null) {
    const uncovered = FN_UTILS_DATE.addDays(file.coveredBefore, 1);
    if (uncovered > from) from = uncovered;
  }
  if (from > through) return null;
  return { from, through };
};

export const subtractSpans = (span: ITimelineSpan, taken: ITimelineSpan[]): ITimelineSpan[] => {
  const free: ITimelineSpan[] = [];
  let { from } = span;
  for (const cut of [...taken].sort((a, b) => a.from.localeCompare(b.from))) {
    if (cut.through < from || cut.from > span.through) continue;
    if (cut.from > from) free.push({ from, through: FN_UTILS_DATE.addDays(cut.from, -1) });
    from = FN_UTILS_DATE.addDays(cut.through, 1);
  }
  if (from <= span.through) free.push({ from, through: span.through });
  return free;
};

// Dois arquivos do mesmo período somariam o verde, que é translúcido.
export const mergeBoxes = (boxes: ITimelineBox[]): ITimelineBox[] => {
  const merged: ITimelineBox[] = [];
  for (const box of [...boxes].sort((a, b) => a.left - b.left)) {
    const last = merged.at(-1);
    if (!last || box.left > last.left + last.width) {
      merged.push({ ...box });
      continue;
    }
    last.width = Math.max(last.left + last.width, box.left + box.width) - last.left;
  }
  return merged;
};

export const dailyColumns = (files: ICheckInFile[], window: ITimelineSpan): ITimelineColumn[] => {
  const amounts = new Map<string, number>();
  // Arquivos com períodos sobrepostos trazem a mesma linha.
  const counted = new Set<string>();
  for (const { preview } of files) {
    if (!preview) continue;
    for (const item of preview.items) {
      const day = FN_UTILS_DATE.businessDay(item.date);
      if (item.status === 'imported' || day < window.from || day > window.through) continue;
      if (counted.has(item.externalId)) continue;
      counted.add(item.externalId);
      let amount = item.amount;
      const current = amounts.get(day);
      if (current !== undefined) amount += current;
      amounts.set(day, amount);
    }
  }

  const largest = Math.max(...amounts.values());
  return [...amounts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, amount]) => ({
      day,
      amount,
      height: COLUMN_MIN_HEIGHT + COLUMN_GROWTH * Math.sqrt(amount / largest),
      ...toBox({ from: day, through: day }, window)!,
    }));
};

// lastImportThrough pode voltar quando um arquivo antigo é confirmado: quem diz até onde foi é dataThrough.
export const lastImportLabel = ({ type, dataThrough, lastImportDueDate }: Account): string => {
  if (!dataThrough) return 'nenhum extrato ainda';
  if (type === 'credit_card' && lastImportDueDate) {
    return `última fatura venc. ${shortDay(lastImportDueDate)}`;
  }
  return `último extrato até ${shortDay(dataThrough)}`;
};

// Depois de confirmar, a conta já avançou: a cobertura de antes é a menor guardada nos arquivos.
const coveredDay = (account: Account, files: ICheckInFile[]) => {
  if (files.length === 0) return dayOrNull(account.dataThrough);

  const days = files.map((file) => file.coveredBefore);
  if (!days.every(isPresent)) return null;
  return days.sort()[0]!;
};

const buildRow = (account: Account, files: ICheckInFile[], today: string): ICheckInTimelineRow => {
  const window = timelineWindow(today);
  const covered = coveredDay(account, files);
  const gap = gapSince(account, covered, today);
  const filled = files.map(fileSpan).filter(isPresent);

  let coveredBox: ITimelineBox | null = null;
  if (covered !== null) coveredBox = toBox({ from: window.from, through: covered }, window);

  let missing: ITimelineSpan[] = [];
  if (gap) {
    let wanted = window;
    if (gap.span) wanted = gap.span;
    missing = subtractSpans(wanted, filled);
  }

  const boxesOf = (spans: ITimelineSpan[]) =>
    spans.map((span) => toBox(span, window)).filter(isPresent);

  return {
    accountId: account.id,
    name: account.name,
    lastImport: lastImportLabel(account),
    files,
    gap,
    covered: coveredBox,
    filled: boxesOf(filled),
    missing: boxesOf(missing),
    columns: dailyColumns(files, window),
  };
};

export const buildTimeline = ({
  accounts,
  files,
  today,
}: ITimelineInput): ICheckInTimelineRow[] => {
  const read = files.filter(
    (file) => file.preview !== null && !EXCLUDED_FROM_SUMMARY.includes(file.status)
  );

  // Caixinha não tem extrato.
  return accounts
    .filter((account) => account.isActive && account.type !== 'savings')
    .map((account) => {
      const own = read.filter((file) => accountIdOf(file) === account.id);
      return buildRow(account, own, today);
    });
};

export const describeMissing = (rows: ICheckInTimelineRow[]): string => {
  const missing = rows.filter((row) => row.gap && row.files.length === 0).length;
  if (missing === 0) return 'Tudo em dia';
  if (missing === 1) return 'Falta 1 conta';
  return `Faltam ${missing} contas`;
};
