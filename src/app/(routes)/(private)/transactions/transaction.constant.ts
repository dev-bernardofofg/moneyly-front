export const CARD_UNPOSTED_LABEL = 'Previsto e informado no cartão, ainda sem lançamento';

export const TRANSACTION_EMPTY_COPY = {
  filters: {
    title: 'Nenhuma transação com esses filtros',
    description: 'Limpe os filtros para ver as outras.',
  },
  period: {
    title: 'Nenhuma transação neste período',
    description: 'Registre uma transação ou veja os outros períodos.',
  },
  all: {
    title: 'Você ainda não tem transações',
    description: 'Faça o check-in com seu extrato ou registre a primeira.',
  },
} as const;

export const REMOVED_ACCOUNT_LABEL = 'Conta removida';
// Sem a lista de contas não dá para dar nome nem dizer que foi removida.
export const UNKNOWN_ACCOUNT_LABEL = 'Conta filtrada';

export const CATEGORY_CHIP_COPY = {
  fallback: 'Categoria',
  remove: 'Remover filtro da categoria',
} as const;

export const NEW_TRANSACTION_DIALOG = {
  title: 'Nova transação',
  description: 'Adicione uma nova transação',
} as const;
export const DATE_RANGE_PATTERN = 'dd/MM/yy';
export const DATE_RANGE_PLACEHOLDER = 'Escolher datas';
export const PICK_START_LABEL = 'Escolha a data inicial';
export const PICK_END_LABEL = 'Escolha a data final';
