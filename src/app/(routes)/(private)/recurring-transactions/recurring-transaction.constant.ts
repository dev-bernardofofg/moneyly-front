export const RECURRING_SUMMARY_LIMIT = 100;
export const CONFLICT_STATUS = 409;
// Na célula do calendário, deste valor em diante o total vira "12,3 mil".
export const CELL_SHORT_FROM_CENTS = 1_000_000;
// De cem mil em diante a casa decimal não cabe: arredonda para o milhar.
export const CELL_ROUND_FROM_CENTS = 10_000_000;
export const CELL_ROUND_STEP_CENTS = 100_000;
export const MONTHS_PER_YEAR = 12;

// Na ordem do dayOfWeek da API (0 = domingo).
export const EVERY_WEEKDAY = [
  'Todo domingo',
  'Toda segunda',
  'Toda terça',
  'Toda quarta',
  'Toda quinta',
  'Toda sexta',
  'Todo sábado',
] as const;
export const EVERY_DAY = 'Todo dia';
export const MONTHLY_WORDS = { every: 'Todo dia' } as const;
export const YEARLY_WORDS = { every: 'Todo', of: 'de' } as const;
export const YEARLY_MONTH_PATTERN = 'MMMM';

export const NEXT_DAY_PATTERN = 'dd/MM';
export const NEXT_WORDS = {
  paused: 'pausada',
  today: 'hoje',
  tomorrow: 'amanhã',
  paidOn: 'paga em',
  in: 'em',
  days: 'dias',
} as const;

export const GAUGE_WORDS = {
  title: 'Fixo por mês',
  committed: 'da renda fixa comprometida',
  income: 'Entra',
  left: 'Sobra',
  missing: 'Falta',
  noIncome: 'Cadastre o salário',
  partial: 'só os itens desta página',
} as const;

export const PERIOD_DAY_PATTERN = 'd MMM';
export const MAX_CELL_ICONS = 3;
export const PAID_MARK = '✓';
export const CALENDAR_WORDS = {
  paid: 'paga',
  remaining: 'Ainda sai até',
  to: 'a',
  receives: 'recebe',
} as const;

export const TABLE_WORDS = {
  item: 'Item',
  when: 'Quando',
  amount: 'Valor',
  active: 'Ativa',
  actions: 'Ações',
  income: 'Entradas',
  expense: 'Saídas',
  perMonth: 'por mês',
  installment: 'parcela',
  of: 'de',
  finished: 'concluída',
} as const;

export const AMOUNT_WORDS = {
  edit: 'Editar valor de',
  field: 'Valor de',
  income: 'Entrada de',
  expense: 'Saída de',
  saving: 'salvando',
} as const;

// A barra à esquerda (na primeira célula ou no cartão) marca a linha sem depender só da cor.
export const HIGHLIGHTED_ROW_CLASS =
  'bg-primary-strong/10 [&>td:first-child]:shadow-[inset_3px_0_0_0_hsl(var(--primary-strong))] [&:is(li)]:border-l-4 [&:is(li)]:border-l-primary-strong';

// Em missedIn, a palavra que vem depois é o mês ou o ano que faltou.
export const SEEN_WORDS = {
  months: 'meses',
  monthsInARow: 'meses seguidos',
  from: 'de',
  to: 'a',
  weekly: 'vezes, toda semana',
  missedWeek: 'mas não veio na última',
  years: 'anos seguidos',
  missedIn: 'mas não veio em',
} as const;
export const MONTH_NAME_PATTERN = 'MMMM';
export const YEAR_PATTERN = 'yyyy';

export const NEW_RECURRING_WORDS = {
  title: 'Nova recorrente',
  description: 'Adicione uma nova transação recorrente',
} as const;

// Campo que o back aponta quando recusa o lote inteiro.
export const BATCH_ERROR_FIELD = 'items';

export const SUGGESTION_WORDS = {
  found: 'Achei',
  repeatsOne: 'que se repete nos seus lançamentos',
  repeatsMany: 'que se repetem nos seus lançamentos',
  hint: 'Marque o que é fixo. Nada é cadastrado antes de você confirmar.',
  byHand: 'Cadastrar à mão',
  registerNone: 'Cadastrar marcadas',
  register: 'Cadastrar',
  checkedOne: 'marcada',
  checkedMany: 'marcadas',
  registeredOne: 'recorrente cadastrada',
  registeredMany: 'recorrentes cadastradas',
  suggestionOne: 'sugestão',
  suggestionMany: 'sugestões',
  dialogTitle: 'Sugestões',
  dialogDescription: 'O que se repete nos seus lançamentos e ainda não é recorrente',
} as const;

export const SCREEN_WORDS = {
  tableTitle: 'Suas recorrentes',
  emptyTitle: 'Nada se repetiu ainda',
  emptyDescription: 'Cadastre o salário e as contas fixas para o Saldo Livre contar com eles.',
  listError: 'Não foi possível carregar as recorrentes.',
  suggestionsError: 'Não foi possível carregar as sugestões.',
  calendarError: 'Não foi possível carregar o calendário.',
  startRegion: 'Sem recorrentes',
  loadingList: 'Carregando recorrentes',
  loadingGauge: 'Carregando medidor',
  loadingCalendar: 'Carregando calendário',
} as const;
