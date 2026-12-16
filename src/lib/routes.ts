export const ROUTES = {
  DASHBOARD: '/dashboard',
  INSIGHTS: '/insights',
  TRANSACTIONS: '/transactions',
  RECURRING_TRANSACTIONS: '/recurring-transactions',
  CATEGORIES: '/categories',
  ACCOUNTS: '/accounts',
  CARD_BILLS: '/card-bills',
  PROFILE: '/profile',
  AUTH: '/auth',
  OVERTIME: '/overtime',
  CHECK_IN: '/check-in',
};

// Só caminho interno (open redirect) e sem loop em /auth. O browser remove tab/quebra de linha
// ao resolver a URL, então "/\t/host" viraria "//host": qualquer barra invertida ou controle é recusado.
export const getSafeRedirect = (next: string | null) => {
  if (!next) return ROUTES.DASHBOARD;
  if (!next.startsWith('/') || next.startsWith('//')) return ROUTES.DASHBOARD;
  if (/[\\\u0000-\u001f]/.test(next)) return ROUTES.DASHBOARD;
  if (next.startsWith(ROUTES.AUTH)) return ROUTES.DASHBOARD;
  return next;
};
