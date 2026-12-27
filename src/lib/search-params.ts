import { getTransactionsQueryParamsTypeEnum } from '@/api/generated/types/GetTransactions';
import { ROUTES } from '@/lib/routes';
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

const serializeTransactionFilters = createSerializer(transactionFilterParams);

export const transactionsHref = (filters: ITransactionFilters) =>
  serializeTransactionFilters(ROUTES.TRANSACTIONS, filters);
