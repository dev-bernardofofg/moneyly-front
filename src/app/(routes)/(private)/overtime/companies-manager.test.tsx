import type { Company } from '@/api/generated';
import type { GetCompanies200 } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { IMutationOptionsMock, IMutationSuccessMock } from '@/types/routes-overtime.type';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CompaniesManager } from './companies-manager';

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  onRemoved: (() => {}) as IMutationSuccessMock['onSuccess'],
}));

const query = vi.hoisted(() => ({
  data: undefined as GetCompanies200 | undefined,
  isLoading: false,
  isPending: false,
  isLoadingError: false,
  fetchStatus: 'idle',
  errorUpdateCount: 0,
  refetch: vi.fn(),
}));

vi.mock('@/api/generated/hooks/companies/companies', () => ({
  useGetCompanies: () => ({ ...query }),
  useDeleteCompaniesId: (options: IMutationOptionsMock) => {
    mocks.onRemoved = options.mutation.onSuccess;
    return { mutate: vi.fn() };
  },
  getGetCompaniesQueryKey: () => ['/companies'],
}));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: mocks.invalidate } }));
vi.mock('@/forms/upsert-company.form', () => ({ UpsertCompanyForm: () => null }));

const COMPANY: Company = {
  id: 'company-1',
  userId: 'user-1',
  name: 'Estúdio Farol',
  hourlyRate: 3500,
  isActive: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

afterEach(() => {
  cleanup();
  query.data = undefined;
  query.isLoading = false;
  query.isPending = false;
  query.isLoadingError = false;
  query.fetchStatus = 'idle';
  query.errorUpdateCount = 0;
  query.refetch.mockReset();
  mocks.invalidate.mockReset();
});

describe('CompaniesManager', () => {
  it('shows a retry when the companies fail', () => {
    query.isLoadingError = true;
    render(<CompaniesManager />);

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as empresas.');
    expect(screen.queryByText('Nenhuma empresa cadastrada')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(query.refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the alert busy while retrying a failed load', () => {
    query.isLoading = true;
    query.isPending = true;
    query.fetchStatus = 'fetching';
    query.errorUpdateCount = 1;
    render(<CompaniesManager />);

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toHaveAttribute(
      'aria-busy',
      'true'
    );
    expect(screen.queryByLabelText('Carregando empresas')).not.toBeInTheDocument();
  });

  it('shows the error when the first load pauses without network', () => {
    query.isPending = true;
    query.fetchStatus = 'paused';
    render(<CompaniesManager />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma empresa cadastrada')).not.toBeInTheDocument();
  });

  it('shows a skeleton and no count while loading', () => {
    query.isLoading = true;
    query.isPending = true;
    render(<CompaniesManager />);

    expect(screen.getByLabelText('Carregando empresas')).toBeInTheDocument();
    expect(screen.queryByText(/cadastrada/)).not.toBeInTheDocument();
  });

  it('says there is no company only when the list answered empty', () => {
    query.data = { data: [] };
    render(<CompaniesManager />);

    expect(screen.getByText('Nenhuma empresa cadastrada')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('refreshes the companies and the history after a removal', () => {
    query.data = { data: [COMPANY] };
    render(<CompaniesManager />);

    act(() => mocks.onRemoved(undefined, { id: 'company-1' }));

    const keys = mocks.invalidate.mock.calls.map(([filters]) => filters.queryKey[0]);
    expect(keys).toEqual(['/companies', '/overtime/']);
  });

  it('tells the screen which company was removed', () => {
    query.data = { data: [COMPANY] };
    const onRemoved = vi.fn();
    render(<CompaniesManager onRemoved={onRemoved} />);

    act(() => mocks.onRemoved(undefined, { id: 'company-1' }));

    expect(onRemoved).toHaveBeenCalledWith('company-1');
  });

  it('names the company in the edit and remove buttons', () => {
    query.data = { data: [COMPANY] };
    render(<CompaniesManager />);

    expect(screen.getByRole('button', { name: 'Editar Estúdio Farol' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remover Estúdio Farol' })).toBeInTheDocument();
  });
});
