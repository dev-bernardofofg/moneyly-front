import type { CheckInStage, CheckInStatus } from '@/types/routes-check-in.type';

// Depois de gravar (ou falhar gravando) a conta não muda mais: parte das linhas pode já existir.
export const ACCOUNT_CHANGEABLE: CheckInStatus[] = ['ready', 'review'];

// Mover depois de uma falha poderia duplicar o que já foi gravado; remover só tira da tela.
export const ROW_REMOVABLE: CheckInStatus[] = ['ready', 'review', 'confirmFailed'];

export const SAVED_LABEL = '✓ salvo';

export const MISSING_CATEGORY_MESSAGE =
  'Escolha a categoria de todas as linhas para importar este arquivo.';

export const MOVE_FILE_NOTE =
  'Ao mover, o arquivo é lido de novo e as categorias voltam ao sugerido.';
export const BILL_ROWS_NOTE = 'Todas as linhas contam nesta fatura, inclusive parcelas antigas.';

// Arquivo que ainda não foi lido para uma conta.
export const EXCLUDED_FROM_SUMMARY: CheckInStatus[] = ['failed', 'needsAccount', 'previewing'];

export const CHECK_IN_STEPS = ['Enviar extratos', 'Revisar exceções', 'Confirmar'] as const;

export const STAGE_STEP: Record<CheckInStage, number> = {
  upload: 1,
  review: 2,
  summary: 3,
  done: 3,
};

export const STAGE_HINT: Record<CheckInStage, string> = {
  upload: 'envie os extratos',
  review: 'revise as exceções',
  summary: 'revise e confirme',
  done: 'check-in concluído',
};

// Textos provisórios: falta conferir como o Nubank e o Inter chamam esse número.
export const OPEN_BILL_LABEL = 'Quanto falta pagar da fatura aberta';
export const OPEN_BILL_HINT = 'Compras desde o último fechamento. Não some a fatura já fechada.';

export const SAVINGS_HINT = 'Antes do imposto de renda. Não é o valor líquido';

export const CHOOSE_CATEGORY_LABEL = 'Escolher';

export const SALARY_DAY_PATTERN = 'dd/MM';

export const UNNAMED_CATEGORY_NAME = 'Outros';

// Acima disso a bandeja troca os botões de conta por um seletor.
export const MAX_ACCOUNT_BUTTONS = 4;

export const SUMMARY_STATS = [
  { key: 'auto', label: 'sozinhos' },
  { key: 'reviewed', label: 'com você' },
  { key: 'ignored', label: 'repetidos' },
] as const;

export const OPEN_ITEMS_NOTE = 'O que ficar em aberto entra como lançamento comum.';
export const NOTHING_SAVED_NOTE = 'Nada é salvo antes disso.';
