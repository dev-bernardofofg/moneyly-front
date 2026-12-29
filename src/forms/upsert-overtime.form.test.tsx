import { getGetOverviewForecastQueryKey } from '@/api/generated/hooks/overview/overview';
import { Dialog } from '@/components/ui/dialog';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UpsertOvertimeForm } from './upsert-overtime.form';
import type { Company, OvertimeRecord } from '@/api/generated';
import type { GetCompanies200 } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { IUpsertOvertimeFormProps } from '@/types/forms.type';

const captured = vi.hoisted(() => ({ invalidateKeys: [] as readonly (readonly unknown[])[] }));

vi.mock('@/hooks/use-upsert-dialog', async () => {
  const actual = await vi.importActual<typeof import('@/hooks/use-upsert-dialog')>(
    '@/hooks/use-upsert-dialog'
  );
  return {
    useUpsertDialog: (options: Parameters<typeof actual.useUpsertDialog>[0]) => {
      captured.invalidateKeys = options.invalidateKeys;
      return actual.useUpsertDialog(options);
    },
  };
});
const companiesQuery = vi.hoisted(() => ({
  data: { data: [] } as GetCompanies200 | undefined,
  isLoading: false,
  isPending: false,
  isLoadingError: false,
  fetchStatus: 'idle',
  errorUpdateCount: 0,
  refetch: vi.fn(),
}));

vi.mock('@/api/generated/hooks/companies/companies', () => ({
  useGetCompanies: () => ({ ...companiesQuery }),
}));
vi.mock('@/api/generated/hooks/categories/categories', () => ({
  useGetCategories: () => ({ data: { data: [] }, isLoading: false }),
}));
vi.mock('@/api/generated/hooks/overtime/overtime', () => ({
  getGetOvertimeQueryKey: () => ['/overtime'],
  getGetOvertimeSummaryQueryKey: () => ['/overtime/summary'],
  usePostOvertime: () => ({ isPending: false, mutate: vi.fn() }),
  usePutOvertimeId: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

const company = (id: string, name: string, hourlyRate: number): Company => ({
  id,
  userId: 'user-1',
  name,
  hourlyRate,
  isActive: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

// 18:00 às 22:15 no fuso de São Paulo.
const RECORD = {
  id: 'record-1',
  companyId: 'company-1',
  company: { id: 'company-1', name: 'Oficina Marés' },
  description: null,
  hourlyRateSnapshot: 3500,
  startTime: '2026-12-10T21:00:00.000Z',
  endTime: '2026-12-11T01:15:00.000Z',
} as unknown as OvertimeRecord;

const renderForm = (props: IUpsertOvertimeFormProps = {}) =>
  render(
    <Dialog>
      <UpsertOvertimeForm {...props} />
    </Dialog>
  );

afterEach(() => {
  cleanup();
  companiesQuery.data = { data: [] };
  companiesQuery.isLoadingError = false;
  companiesQuery.isLoading = false;
  companiesQuery.isPending = false;
  companiesQuery.fetchStatus = 'idle';
  companiesQuery.errorUpdateCount = 0;
});

describe('UpsertOvertimeForm', () => {
  it('invalidates the forecast so the next payment reflects the saved hours', () => {
    render(
      <Dialog>
        <UpsertOvertimeForm />
      </Dialog>
    );

    expect(captured.invalidateKeys).toContainEqual(getGetOverviewForecastQueryKey());
  });

  // No mesmo invólucro da animação o space-y do form não separa os dois campos.
  it('wraps the description apart from the shift and its preview', () => {
    renderForm();

    const shift = screen.getByRole('button', { name: /início e fim/ });
    const description = screen.getByLabelText('Descrição (opcional)');
    const form = shift.closest('form')!;
    const wrapperOf = (node: Element) =>
      [...form.firstElementChild!.children].find((child) => child.contains(node));

    expect(wrapperOf(description)).not.toBe(wrapperOf(shift));
  });

  it('does not offer a category the API ignores', () => {
    render(
      <Dialog>
        <UpsertOvertimeForm />
      </Dialog>
    );

    expect(screen.queryByText(/categoria/i)).toBeNull();
  });
});

describe('UpsertOvertimeForm when editing', () => {
  it('previews the frozen rate when editing', () => {
    companiesQuery.data = { data: [company('company-1', 'Oficina Marés', 4200)] };
    renderForm({ overtimeRecord: RECORD });

    const preview = screen.getByText('4h15 = R$ 148,75');
    expect(preview.closest('[aria-live="polite"]')).not.toBeNull();
    expect(screen.getByText('R$ 35,00/h, valor deste registro')).toBeInTheDocument();
  });

  it('shows the removed company in the select', () => {
    companiesQuery.data = { data: [company('company-2', 'Ateliê Cambuí', 4200)] };
    renderForm({ overtimeRecord: RECORD });

    expect(screen.getByRole('combobox', { name: 'Empresa' })).toHaveTextContent(
      'Oficina Marés (removida)'
    );
    expect(screen.getByText('R$ 35,00/h, valor deste registro')).toBeInTheDocument();
  });

  it('previews the current rate of another company', () => {
    companiesQuery.data = {
      data: [
        company('company-1', 'Oficina Marés', 3500),
        company('company-2', 'Ateliê Cambuí', 4200),
      ],
    };
    renderForm({ overtimeRecord: RECORD });

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Empresa' }), { key: 'Enter' });
    fireEvent.click(screen.getByRole('option', { name: 'Ateliê Cambuí' }));

    expect(screen.getByText('R$ 42,00/h, valor atual da empresa')).toBeInTheDocument();
    expect(screen.getByText('4h15 = R$ 178,50')).toBeInTheDocument();
  });

  it('keeps the record company and offers a retry when the companies fail', () => {
    companiesQuery.data = undefined;
    companiesQuery.isLoadingError = true;
    renderForm({ overtimeRecord: RECORD });

    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeInTheDocument();
    const select = screen.getByRole('combobox', { name: 'Empresa' });
    expect(select).toHaveTextContent('Oficina Marés');
    expect(select).not.toHaveTextContent('(removida)');
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as empresas.');
    expect(screen.getByText('4h15 = R$ 148,75')).toBeInTheDocument();
  });
});

describe('UpsertOvertimeForm while retrying the companies', () => {
  it('keeps the alert busy and the record company in the select', () => {
    companiesQuery.data = undefined;
    companiesQuery.isLoading = true;
    companiesQuery.isPending = true;
    companiesQuery.fetchStatus = 'fetching';
    companiesQuery.errorUpdateCount = 1;
    renderForm({ overtimeRecord: RECORD });

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toHaveAttribute(
      'aria-busy',
      'true'
    );
    expect(screen.getByRole('combobox', { name: 'Empresa' })).toHaveTextContent('Oficina Marés');
  });
});

describe('UpsertOvertimeForm on a new shift', () => {
  it('shows a retry in place of the select when the companies fail', async () => {
    companiesQuery.data = undefined;
    companiesQuery.isLoadingError = true;
    renderForm();

    expect(screen.queryByRole('combobox', { name: 'Empresa' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(companiesQuery.refetch).toHaveBeenCalledTimes(1);
    // O botão fica dentro do form: sem type="button" ele o enviaria.
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toHaveAttribute(
      'type',
      'button'
    );
  });

  it('offers only the retry and cancel when the companies fail', () => {
    companiesQuery.data = undefined;
    companiesQuery.isLoadingError = true;
    renderForm({ defaultDate: '2026-12-10' });

    expect(screen.queryByRole('button', { name: 'Registrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /início e fim/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Descrição (opcional)')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  });

  it('starts on the given date', () => {
    renderForm({ defaultDate: '2026-12-10' });

    fireEvent.click(screen.getByRole('button', { name: '10/12/26 · início e fim' }));
    fireEvent.click(screen.getByRole('button', { name: '18' }));
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    fireEvent.click(screen.getByRole('button', { name: '21' }));
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }));

    expect(screen.getByText('10/12/26 · 18:00 → 21:00')).toBeInTheDocument();
  });
});
