import {
  getTransactionsQueryParamsSortEnum,
  getTransactionsQueryParamsTypeEnum,
} from '@/api/generated/types/GetTransactions';
import { OTHERS_ID, UNDETAILED_ID } from '@/constants/insights.constant';
import { ROUTES } from '@/lib/routes';
import type { ICardBillsTarget } from '@/types/routes-card-bills.type';
import type { ITransactionFilters } from '@/types/routes-transactions.type';
import { createParser, createSerializer, parseAsStringLiteral } from 'nuqs';
import { z } from 'zod';

// Mesmo critério do back: valor fora do formato é ignorado em vez de virar erro da API.
const uuidSchema = z.string().uuid();
const daySchema = z.string().date();

export const parseAsUuid = createParser({
  parse: (value) => (uuidSchema.safeParse(value).success ? value : null),
  serialize: (value: string) => value,
});

export const parseAsDay = createParser({
  parse: (value) => (daySchema.safeParse(value).success ? value : null),
  serialize: (value: string) => value,
});

export const transactionFilterParams = {
  type: parseAsStringLiteral(Object.values(getTransactionsQueryParamsTypeEnum)),
  account: parseAsUuid,
  category: parseAsUuid,
};

export const transactionSortParam = parseAsStringLiteral(
  Object.values(getTransactionsQueryParamsSortEnum)
).withDefault('date');

const serializeTransactionFilters = createSerializer(transactionFilterParams);

export const transactionsHref = (filters: ITransactionFilters) =>
  serializeTransactionFilters(ROUTES.TRANSACTIONS, filters);

export const cardBillsParams = {
  card: parseAsUuid,
  due: parseAsDay,
};

const serializeCardBills = createSerializer(cardBillsParams);

export const cardBillsHref = (target: ICardBillsTarget) =>
  serializeCardBills(ROUTES.CARD_BILLS, target);

export const parseAsInsightsCategory = createParser({
  parse: (value) => {
    if (value === OTHERS_ID || value === UNDETAILED_ID) return value;
    return parseAsUuid.parse(value);
  },
  serialize: (value: string) => value,
});

export const insightsParams = { category: parseAsInsightsCategory };
