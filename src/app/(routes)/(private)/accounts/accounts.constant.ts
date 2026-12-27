export const MONEY_FLOW_PARAM = 'flow';

export const FLOW_HINT_ALL = 'Toque num nome para abrir, numa faixa para ver os lançamentos.';
export const FLOW_HINT_LEVEL = 'Toque numa faixa ou categoria para ver os lançamentos.';
export const MANUAL_BILLS_NOTE =
  'Faturas marcadas como pagas à mão não aparecem: não dá para saber de qual conta o dinheiro saiu.';
export const FLOW_EMPTY_MESSAGE = 'Nada por aqui neste período.';
export const lateDataMessage = (day: string) => `Os dados vão até ${day}.`;
export const CHECK_IN_LINK_LABEL = 'Fazer check-in';

export const FLOW_ERROR_MESSAGE = 'Não foi possível carregar o caminho do dinheiro.';
export const ENTRIES_ERROR_MESSAGE = 'Não foi possível carregar os lançamentos.';
export const TRANSFERS_ERROR_MESSAGE = 'Não foi possível carregar as transferências.';
export const FLOW_LOADING_LABEL = 'Carregando o caminho do dinheiro';

export const FLOW_TITLE = 'Caminho do dinheiro';
export const FLOW_PANEL_LABEL = 'Detalhes do caminho';
export const FLOW_TRAIL_LABEL = 'Caminho até aqui';
export const FLOW_ROOT_CRUMB = 'Tudo';
export const FLOW_BACK_LABEL = 'Voltar';
export const CRUMB_CLASS =
  'min-h-11 min-w-11 cursor-pointer rounded-md px-1.5 transition-colors hover:text-foreground md:min-h-9 md:min-w-0';
export const PERIOD_SUMMARY_TITLE = 'Resumo do período';

export const INCOME_TOTAL_ALL = 'Entrou nas contas';
export const OUTCOME_TOTAL_ALL = 'Saiu das contas';
export const INCOME_TOTAL_ACCOUNT = 'Entrou';
export const OUTCOME_TOTAL_ACCOUNT = 'Saiu';
export const LEVEL_TOTAL_LABEL = 'Total';
export const NO_MOVEMENT_LABEL = 'sem movimento';
export const SURPLUS_LABEL = 'Sobrou';
export const DEFICIT_LABEL = 'Faltou';
export const alreadyThereMessage = (amount: string) => `${amount} já estavam na conta`;
export const balanceSinceLabel = (day: string) => `saldo desde ${day}`;
export const PATHS_TITLE = 'Maiores caminhos';
export const PATHS_SHOWN = 6;
export const PATHS_SHOWN_PHONE = 5;
export const morePathsLabel = (count: number) => {
  if (count === 1) return 'Mais 1 caminho';
  return `Mais ${count} caminhos`;
};
export const PANEL_BESIDE_QUERY = '(min-width: 1024px)';

export const TRANSFER_LABEL = 'Transferir';
export const EDIT_ACCOUNT_LABEL = 'Editar conta';
export const NEW_TRANSFER_TITLE = 'Nova transferência';
export const NEW_TRANSFER_DESCRIPTION = 'Dinheiro movido entre as suas contas';

export const CLOSE_LABEL = 'fechar';
export const NET_TRANSFER_NOTE = 'já descontado o que voltou';
export const OPEN_INCOME_LABEL = 'Abrir entradas';
export const OPEN_EXPENSES_LABEL = 'Abrir gastos';

export const ALL_TRANSFERS_TITLE = 'Transferências do período';
export const NO_TRANSFERS_MESSAGE = 'Nenhuma transferência neste período.';
export const transferCountLabel = (count: number) => {
  if (count === 1) return '1 transferência no período';
  return `${count} transferências no período`;
};
export const CAME_BACK_LABEL = 'voltou';
export const REMOVE_TRANSFER_LABEL = 'Remover transferência';
export const REMOVE_TRANSFER_DESCRIPTION =
  'Os saldos das duas contas voltam ao que eram antes dela.';
export const TRANSFER_REMOVED_MESSAGE = 'Transferência removida';

export const ENTRIES_LIMIT = 8;
export const NO_ENTRIES_MESSAGE = 'Nenhum lançamento encontrado.';
export const SEE_TRANSACTIONS_LABEL = 'Ver em Transações';
export const SEE_BILLS_LABEL = 'Ver em Faturas';
export const TRANSFER_LIST_LABEL = 'Transferências';
export const ENTRIES_LIST_LABEL = 'Lançamentos';
export const PAID_ON_PREFIX = 'pago em';

export const PAGE_TITLE = 'Contas e cartões';
export const NEW_ACCOUNT_LABEL = 'Nova conta';
export const NEW_ACCOUNT_TITLE = 'Nova conta ou cartão';
export const NEW_ACCOUNT_DESCRIPTION = 'Cadastre de onde o dinheiro sai';
export const NEW_ACCOUNT_FAB_TITLE = 'Nova conta, cartão ou caixinha';
export const NEW_ACCOUNT_FAB_DESCRIPTION =
  'Cadastre de onde o dinheiro sai e onde ele fica guardado';
export const INVITE_LABEL = 'Cadastre uma conta';
export const INVITE_DESCRIPTION = 'Com uma conta cadastrada, o caminho do dinheiro aparece aqui.';

export const TOTALS_LABEL = 'Saldos de agora';
export const CHECKING_TOTAL_LABEL = 'Em contas';
export const PARTIAL_TOTAL_NOTE = 'só as contas com saldo informado';
export const SAVED_TOTAL_LABEL = 'Guardado';
export const OWED_TOTAL_LABEL = 'Faturas a pagar';

export const ACCOUNT_LIST_LABEL = 'Contas';
export const CARD_LIST_LABEL = 'Cartões';
export const ACCOUNTS_LOADING_LABEL = 'Carregando contas';
export const ACCOUNTS_ERROR_MESSAGE = 'Não foi possível carregar as contas.';
export const ACCOUNT_SKELETON_IDS = ['first', 'second', 'third', 'fourth'];
export const CARD_SKELETON_IDS = ['first', 'second'];

export const DEFAULT_ACCOUNT_LABEL = 'Padrão';
export const CHECKING_TYPE_LABEL = 'conta corrente';
export const SAVINGS_TYPE_LABEL = 'caixinha';
export const DATA_THROUGH_PREFIX = 'dados até';
export const NO_DATA_LABEL = 'sem dados';
export const LATE_SPOKEN = 'em atraso';
export const ASK_BALANCE_LABEL = 'Informar saldo';
export const NO_BALANCE_SPOKEN = 'saldo não informado';
export const ASK_LIMIT_LABEL = 'Informar limite';

export const EDIT_LABEL = 'Editar';
export const REMOVE_LABEL = 'Remover';
export const REMOVE_ACCOUNT_TITLE = 'Remover conta';
export const REMOVE_ACCOUNT_DESCRIPTION = 'As transações já lançadas continuam no histórico.';
export const ACCOUNT_REMOVED_MESSAGE = 'Conta removida';

export const cardDaysLabel = (closingDay: number, dueDay: number) =>
  `fecha dia ${closingDay} · vence dia ${dueDay}`;
