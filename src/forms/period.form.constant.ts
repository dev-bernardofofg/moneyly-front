// Duração sugerida do próximo período.
export const SUGGESTED_PERIOD_MONTHS = 1;
export const PERIOD_DAY_PATTERN = 'dd/MM';
// O calendário precisa alcançar o ano seguinte num fechamento de dezembro.
export const PERIOD_CALENDAR_YEARS_AHEAD = 1;
export const PERIOD_CALENDAR_YEARS_BACK = 5;
// POST /start responde 409 se o primeiro acesso já acabou ou se o período mudou na operação.
export const START_PERIOD_CONFLICT_STATUS = 409;
