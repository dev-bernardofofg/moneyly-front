import type { CheckInStatus } from '@/types/routes-check-in.type';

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

export const OPEN_BILL_HINT = 'Compras desde o último fechamento. Não some a fatura já fechada.';

export const SAVINGS_HINT = 'Antes do imposto de renda. Não é o valor líquido';

export const CHOOSE_CATEGORY_LABEL = 'Escolher';

export const SALARY_DAY_PATTERN = 'dd/MM';

// Mesma janela com que o back casa as duas pontas de uma transferência.
export const TRANSFER_MATCH_WINDOW_MS = 24 * 60 * 60 * 1000;

export const UNNAMED_CATEGORY_NAME = 'Outros';

export const CATEGORIES_MISSING_MESSAGE =
  'Os gastos foram salvos, mas as categorias não carregaram.';

// Acima disso a bandeja troca os botões de conta por um seletor.
export const MAX_ACCOUNT_BUTTONS = 4;

export const SUMMARY_STATS = [
  { key: 'auto', label: 'sozinhos' },
  { key: 'reviewed', label: 'com você' },
  { key: 'ignored', label: 'repetidos' },
] as const;

export const UNSAVED_VALUES_WARNING = 'Os valores que você digitou não foram salvos.';

export const OPEN_ITEMS_NOTE = 'O que ficar em aberto entra como lançamento comum.';
export const NOTHING_SAVED_NOTE = 'Nada é salvo antes disso.';

// Com translate, o painel do SwapFade vira a referência do botão fixo do celular, que pularia de
// lugar na entrada e na saída: abaixo de md ele só muda a opacidade.
export const REVIEW_SWAP_CLASS =
  'max-md:motion-safe:transition-opacity max-md:translate-none motion-reduce:transition-none';
