const FULL_MONTH_NAME =
  /(Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro)/g;
const ABBREVIATION_LENGTH = 3;

export const shortPeriodLabel = (label: string): string =>
  label
    .replace(FULL_MONTH_NAME, (month) => month.slice(0, ABBREVIATION_LENGTH))
    .replace(' - ', ' – ');
