import type { RecurringSuggestion } from '@/api/generated';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CustomAxiosError } from '@/types/error.type';
import type {
  IRefusedField,
  ISuggestionPayload,
  ISuggestionPayloadInput,
} from '@/types/routes-recurring-transactions.type';
import {
  BATCH_ERROR_FIELD,
  MONTH_NAME_PATTERN,
  SEEN_WORDS,
  SUGGESTION_WORDS,
  YEAR_PATTERN,
} from './recurring-transaction.constant';

// Sem centavos: aqui a faixa só dá a ideia de quanto varia.
const wholeCurrency = (cents: number) =>
  FN_UTILS_NUMBERS.formatCurrency(Math.round(cents / 100) * 100).replace(/,00$/, '');

export const describeSeen = (suggestion: RecurringSuggestion): string => {
  const { frequency, occurrences, isMissing, minAmount, maxAmount } = suggestion;
  const lastDay = FN_UTILS_DATE.businessDay(suggestion.lastDate);

  if (frequency === 'weekly') {
    const seen = `${occurrences} ${SEEN_WORDS.weekly}`;
    if (!isMissing) return seen;
    return `${seen}, ${SEEN_WORDS.missedWeek}`;
  }

  if (frequency === 'yearly') {
    const seen = `${occurrences} ${SEEN_WORDS.years}`;
    if (!isMissing) return seen;
    const nextYear = FN_UTILS_DATE.formatDay(FN_UTILS_DATE.addMonths(lastDay, 12), YEAR_PATTERN);
    return `${seen}, ${SEEN_WORDS.missedIn} ${nextYear}`;
  }

  if (isMissing) {
    const nextMonth = FN_UTILS_DATE.formatDayWords(
      FN_UTILS_DATE.addMonths(lastDay, 1),
      MONTH_NAME_PATTERN
    );
    return `${occurrences} ${SEEN_WORDS.months}, ${SEEN_WORDS.missedIn} ${nextMonth}`;
  }

  const min = wholeCurrency(minAmount);
  const max = wholeCurrency(maxAmount);
  if (min === max) return `${occurrences} ${SEEN_WORDS.monthsInARow}`;
  return `${occurrences} ${SEEN_WORDS.months}, ${SEEN_WORDS.from} ${min} ${SEEN_WORDS.to} ${max}`;
};

export const suggestionsTitle = (count: number) => {
  let repeats: string = SUGGESTION_WORDS.repeatsMany;
  if (count === 1) repeats = SUGGESTION_WORDS.repeatsOne;
  return `${SUGGESTION_WORDS.found} ${count} ${repeats}`;
};

export const registerLabel = (count: number) => {
  if (count === 0) return SUGGESTION_WORDS.registerNone;
  let checked: string = SUGGESTION_WORDS.checkedMany;
  if (count === 1) checked = SUGGESTION_WORDS.checkedOne;
  return `${SUGGESTION_WORDS.register} ${count} ${checked}`;
};

export const registeredLabel = (count: number) => {
  if (count === 1) return `1 ${SUGGESTION_WORDS.registeredOne}`;
  return `${count} ${SUGGESTION_WORDS.registeredMany}`;
};

export const toSuggestionPayload = ({
  source,
  amount,
}: ISuggestionPayloadInput): ISuggestionPayload => {
  const { key, type, title, categoryId, accountId, frequency, lastDate } = source;
  const payload: ISuggestionPayload = {
    key,
    type,
    title,
    amount,
    categoryId,
    accountId,
    frequency,
    lastDate,
  };
  if (source.dayOfMonth !== null) payload.dayOfMonth = source.dayOfMonth;
  if (source.dayOfWeek !== null) payload.dayOfWeek = source.dayOfWeek;
  return payload;
};

// Lote recusado pela validação: `error` é genérico e o motivo (ex.: o teto de itens) vem em `details`.
export const batchErrorMessage = (error: CustomAxiosError) => {
  const details: unknown = error.data?.details;
  if (Array.isArray(details)) {
    const refused = (details as IRefusedField[]).find(({ field }) => field === BATCH_ERROR_FIELD);
    if (refused) return refused.message;
  }
  return getErrorMessage(error);
};

export const suggestionsButtonLabel = (count: number): string => {
  if (count === 1) return `${count} ${SUGGESTION_WORDS.suggestionOne}`;
  return `${count} ${SUGGESTION_WORDS.suggestionMany}`;
};

// O Radix ouve o Esc no documento, antes do campo: sem segurar, desistir do valor fecharia o diálogo.
export const keepsDialogOpen = (event: KeyboardEvent) => {
  const { target } = event;
  if (target instanceof HTMLInputElement && target.type !== 'checkbox') event.preventDefault();
};
