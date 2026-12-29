import { describe, expect, it } from 'vitest';
import { FN_UTILS_DATE } from './date';

describe('dias de calendário', () => {
  it('lê o dia de São Paulo de um instante da API', () => {
    expect(FN_UTILS_DATE.businessDay('2027-01-05T03:00:00.000Z')).toBe('2027-01-05');
    expect(FN_UTILS_DATE.businessDay('2027-01-05T02:59:59.000Z')).toBe('2027-01-04');
  });

  it('mostra o dia anterior ao fim exclusivo', () => {
    expect(FN_UTILS_DATE.lastDayOf('2027-01-01T03:00:00.000Z')).toBe('2026-12-31');
  });

  it('volta para a segunda da semana', () => {
    expect(FN_UTILS_DATE.mondayOf('2027-01-03')).toBe('2026-12-28');
    expect(FN_UTILS_DATE.mondayOf('2026-12-28')).toBe('2026-12-28');
  });

  it('escreve o dia por extenso em português', () => {
    expect(FN_UTILS_DATE.formatDayWords('2026-12-10', "d 'de' MMMM")).toBe('10 de dezembro');
  });

  it('soma dias e meses sobre yyyy-MM-dd', () => {
    expect(FN_UTILS_DATE.addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(FN_UTILS_DATE.addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(FN_UTILS_DATE.addMonths('2027-01-31', 1)).toBe('2027-02-28');
  });
});
