import type { Company } from '@/api/generated/types/Company';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IShiftFixtureInput } from '@/types/routes-overtime.type';
import type { AxiosRequestConfig } from 'axios';

const NAMES: Record<string, string> = {
  farol: 'Estúdio Farol',
  cambui: 'Ateliê Cambuí',
  mares: 'Oficina Marés',
};

// 09:00 no fuso de São Paulo; R$ 35,00 por hora.
export const shiftRecord = ({ day, hours, companyId = 'farol' }: IShiftFixtureInput) => {
  const [year, month] = day.split('-').map(Number);
  const record: OvertimeRecord = {
    id: `${day}-${companyId}`,
    userId: 'user-1',
    companyId,
    description: null,
    startTime: `${day}T12:00:00.000Z`,
    endTime: `${day}T${12 + hours}:00:00.000Z`,
    hoursWorked: hours.toFixed(2),
    hourlyRateSnapshot: 3500,
    amount: hours * 3500,
    month,
    year,
    transactionId: null,
    createdAt: `${day}T12:00:00.000Z`,
    updatedAt: `${day}T12:00:00.000Z`,
    company: { id: companyId, name: NAMES[companyId] },
  };
  return record;
};

// Do mais novo para o mais antigo, como a API.
export const HISTORY: OvertimeRecord[] = [
  shiftRecord({ day: '2026-12-12', hours: 2, companyId: 'cambui' }),
  shiftRecord({ day: '2026-12-10', hours: 4 }),
  shiftRecord({ day: '2026-11-05', hours: 3 }),
  shiftRecord({ day: '2026-10-06', hours: 5, companyId: 'mares' }),
  shiftRecord({ day: '2026-10-02', hours: 1 }),
];

const company = (id: string): Company => ({
  id,
  userId: 'user-1',
  name: NAMES[id],
  hourlyRate: 3500,
  isActive: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

// A Oficina Marés foi removida: só os registros ainda sabem o nome dela.
export const COMPANIES = [company('farol'), company('cambui')];

export const answerOvertime =
  (records: OvertimeRecord[] = HISTORY) =>
  async ({ url }: AxiosRequestConfig) => {
    if (url === '/overtime/') return { data: records, pagination: { hasNext: false } };
    if (url === '/companies/') return { data: COMPANIES };
    if (url === '/overtime/export') return 'csv';
    if (url === '/overview/forecast') {
      const nextPayment = { date: '2027-01-05', salary: 520000, overtime: 21000, total: 541000 };
      return { data: { freeBalance: { nextPayment } } };
    }
    return {};
  };
