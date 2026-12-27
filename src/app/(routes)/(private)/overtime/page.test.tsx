import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { IHeaderMockProps, IMenuMockProps } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OvertimePage from './page';

const state = vi.hoisted(() => ({ summary: undefined as object | undefined }));

const mocks = vi.hoisted(() => ({
  exportCsv: vi.fn(),
  exportPdf: vi.fn(),
  header: vi.fn(),
  listParams: vi.fn(),
  listFails: false,
  summaryFails: false,
  refetchList: vi.fn(),
  refetchSummary: vi.fn(),
}));

vi.mock('@/components/layout/header', () => ({
  Header: (props: IHeaderMockProps) => {
    mocks.header(props);
    return (
      <div>
        <h1>{props.title}</h1>
        {props.actions}
        {props.fabActions.map((action) => (
          <div key={action.label}>{action.children}</div>
        ))}
      </div>
    );
  },
}));
vi.mock('@/components/layout/period-row', () => ({
  PeriodRow: () => <div data-testid="period-row" />,
}));
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: IMenuMockProps) => <div>{children}</div>,
  DropdownMenuTrigger: () => null,
  DropdownMenuContent: ({ children }: IMenuMockProps) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onSelect }: IMenuMockProps) => (
    <button onClick={onSelect}>{children}</button>
  ),
}));
vi.mock('@/components/portals/base-dialog', () => ({ BaseDialog: () => null }));
vi.mock('@/forms/upsert-company.form', () => ({ UpsertCompanyForm: () => null }));
vi.mock('@/forms/upsert-overtime.form', () => ({ UpsertOvertimeForm: () => null }));
vi.mock('@/forms/confirm-action', () => ({ ConfirmActionForm: () => null }));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => ({ user: { name: 'Bernardo' } }) }));
vi.mock('./overtime.table', () => ({ OvertimeTable: () => <p>tabela de horas</p> }));
vi.mock('./overtime-report.export', () => ({ exportOvertimePdf: mocks.exportPdf }));
vi.mock('@/api/generated/hooks/companies/companies', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetCompanies: () => ({ data: { data: [] }, isLoading: false }),
  useDeleteCompaniesId: () => ({ mutate: vi.fn() }),
}));
vi.mock('@/api/generated/hooks/overtime/overtime', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getOvertimeExport: mocks.exportCsv,
  useGetOvertime: (params: object) => {
    mocks.listParams(params);
    return {
      data: undefined,
      isLoading: false,
      isFetching: false,
      isLoadingError: mocks.listFails,
      refetch: mocks.refetchList,
    };
  },
  useGetOvertimeSummary: () => ({
    data: state.summary && { data: state.summary },
    isLoading: false,
    isLoadingError: mocks.summaryFails,
    refetch: mocks.refetchSummary,
  }),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'));
  mocks.exportCsv.mockResolvedValue('csv');
  mocks.exportPdf.mockResolvedValue(undefined);
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.values(mocks).forEach((mock) => {
    if (typeof mock === 'function') mock.mockReset();
  });
  mocks.listFails = false;
  mocks.summaryFails = false;
  state.summary = undefined;
});

const renderPage = () =>
  render(
    <NuqsTestingAdapter>
      <SidebarProvider>
        <TooltipProvider>
          <OvertimePage />
        </TooltipProvider>
      </SidebarProvider>
    </NuqsTestingAdapter>
  );

describe('OvertimePage month', () => {
  it('has no period selector nor overdue warning, only the month navigator', () => {
    renderPage();

    expect(screen.queryByTestId('period-row')).not.toBeInTheDocument();
    expect(mocks.header.mock.calls[0][0].showPeriod).toBeFalsy();
    expect(screen.getByText('Dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeInTheDocument();
  });

  it('exports the CSV of the month shown, not the current one', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));

    fireEvent.click(screen.getAllByRole('button', { name: /^Exportar$/ })[0]);

    await waitFor(() =>
      expect(mocks.exportCsv).toHaveBeenCalledWith(
        expect.objectContaining({ month: 11, year: 2026 })
      )
    );
  });

  it('exports the PDF of the month shown, not the current one', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));

    fireEvent.click(screen.getByRole('button', { name: /PDF/ }));

    await waitFor(() =>
      expect(mocks.exportPdf).toHaveBeenCalledWith(
        expect.objectContaining({ month: 1, year: 2027 })
      )
    );
  });
});

describe('OvertimePage when a request fails', () => {
  it('shows the error instead of the table when the list fails', () => {
    mocks.listFails = true;
    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as horas extras.'
    );
    expect(screen.queryByText('tabela de horas')).not.toBeInTheDocument();
    expect(screen.getAllByText('indisponível')).toHaveLength(2);
  });

  it('shows the error when only the summary fails, and retries just that request', () => {
    mocks.summaryFails = true;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(mocks.refetchSummary).toHaveBeenCalledTimes(1);
    expect(mocks.refetchList).not.toHaveBeenCalled();
  });

  it('shows the table when both requests worked', () => {
    renderPage();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('tabela de horas')).toBeInTheDocument();
  });
});

describe('OvertimePage total hours', () => {
  it('rounds a float sum to whole minutes instead of showing 1h 60min', () => {
    state.summary = {
      totalHours: 1.9999999999999998,
      totalAmount: 0,
      totalRecords: 3,
      byCompany: [],
    };
    renderPage();

    expect(screen.getByText('2h')).toBeInTheDocument();
    expect(screen.queryByText(/60min/)).not.toBeInTheDocument();
  });
});
