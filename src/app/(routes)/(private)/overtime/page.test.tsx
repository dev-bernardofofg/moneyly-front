import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { IConfirmActionFormProps as IConfirmMockProps } from '@/types/forms.type';
import type { IHeaderMockProps, IMenuMockProps } from '@/types/routes-overtime.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { answerOvertime, HISTORY } from './overtime.fixtures';
import OvertimePage from './page';

const mocks = vi.hoisted(() => ({ request: vi.fn(), exportPdf: vi.fn(), header: vi.fn() }));

// Só o HTTP é falso: carga, erro e nova tentativa são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/components/layout/header', async () => {
  const { useIsMobile } = await import('@/hooks/use-mobile');
  return {
    Header: (props: IHeaderMockProps) => {
      const isMobile = useIsMobile();
      mocks.header(props);
      return (
        <header>
          <h1>{props.title}</h1>
          {/* Como o Header de verdade: o navegador próprio só a partir de 768 px. */}
          {!isMobile && props.navigatorSlot}
          {props.actions}
          {props.fabActions.map((action) => (
            <div key={action.label} data-testid={`fab ${action.label}`}>
              {action.children}
            </div>
          ))}
        </header>
      );
    },
  };
});
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: IMenuMockProps) => <div data-testid="menu">{children}</div>,
  DropdownMenuTrigger: () => null,
  DropdownMenuContent: ({ children }: IMenuMockProps) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onSelect }: IMenuMockProps) => (
    <button onClick={onSelect}>{children}</button>
  ),
  DropdownMenuRadioGroup: () => null,
  DropdownMenuRadioItem: () => null,
}));
vi.mock('@/components/portals/base-dialog', () => ({ BaseDialog: () => null }));
vi.mock('@/forms/upsert-company.form', () => ({ UpsertCompanyForm: () => null }));
vi.mock('@/forms/upsert-overtime.form', () => ({ UpsertOvertimeForm: () => null }));
// Só a remoção de empresa responde: as dos plantões repetiriam os nomes das linhas.
vi.mock('@/forms/confirm-action', () => ({
  ConfirmActionForm: ({ title, description, onConfirm }: IConfirmMockProps) =>
    title === 'Remover empresa' ? <button onClick={onConfirm}>{description}</button> : null,
}));
vi.mock('@/contexts', () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => ({ user: { name: 'Lia' } }) }));
vi.mock('./overtime-report.export', () => ({ exportOvertimePdf: mocks.exportPdf }));

const desktopWidth = window.innerWidth;
let client: QueryClient;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-18T15:00:00Z');
  stubChartSize();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockImplementation(answerOvertime());
  mocks.exportPdf.mockResolvedValue(undefined);
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  client.clear();
  window.innerWidth = desktopWidth;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

const renderPage = () =>
  render(
    <NuqsTestingAdapter hasMemory>
      <QueryClientProvider client={client}>
        <SidebarProvider>
          <TooltipProvider>
            <OvertimePage />
          </TooltipProvider>
        </SidebarProvider>
      </QueryClientProvider>
    </NuqsTestingAdapter>
  );

const gauge = () => screen.getByRole('region', { name: 'Total do mês' });
const loaded = () => screen.findByRole('region', { name: 'Total do mês' });
const tab = (name: RegExp) => screen.getByRole('tab', { name });
const openList = async () => {
  fireEvent.mouseDown(tab(/^Plantões/));
  return screen.findByRole('table');
};
// O primeiro menu é o do cabeçalho; a paginação tem outro.
const inMenu = () => within(screen.getAllByTestId('menu')[0]);
const exportParams = () =>
  mocks.request.mock.calls.find(([config]) => config.url === '/overtime/export')?.[0].params;

describe('OvertimePage', () => {
  it('has no period selector nor overdue warning, only the month navigator', async () => {
    renderPage();
    await loaded();

    expect(mocks.header.mock.calls[0][0].showPeriod).toBeFalsy();
    expect(screen.getByText('Dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeInTheDocument();
  });

  it('puts the only month navigator in the header from 768 px', async () => {
    window.innerWidth = 1280;
    renderPage();
    await loaded();

    const previous = screen.getAllByRole('button', { name: 'Mês anterior' });
    expect(previous).toHaveLength(1);
    expect(screen.getByRole('banner')).toContainElement(previous[0]);
  });

  it('puts the only month navigator in the body, before the tabs, on phones', async () => {
    window.innerWidth = 390;
    renderPage();
    await loaded();

    const previous = screen.getAllByRole('button', { name: 'Mês anterior' });
    expect(previous).toHaveLength(1);
    expect(screen.getByRole('banner')).not.toContainElement(previous[0]);
    expect(previous[0].compareDocumentPosition(screen.getByRole('tablist'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it.each([390, 800, 1280])('puts the tabs before the list summary at %ipx', async (width) => {
    window.innerWidth = width;
    renderPage();
    await loaded();
    await openList();

    expect(
      screen.getByRole('tablist').compareDocumentPosition(screen.getByTestId('list-summary'))
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('changes the total from the month navigator in the header', async () => {
    renderPage();
    await loaded();

    const header = within(screen.getByRole('banner'));
    fireEvent.click(header.getByRole('button', { name: 'Próximo mês' }));

    expect(header.getByText('Janeiro de 2027')).toBeInTheDocument();
    await waitFor(() => expect(gauge()).not.toHaveTextContent('R$ 210,00'));
  });

  it('shows a skeleton and no count on the first load', () => {
    mocks.request.mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByRole('status', { name: 'Carregando horas extras' })).toBeInTheDocument();
    expect(tab(/^Plantões/)).toHaveTextContent(/^Plantões$/);
    expect(screen.queryByRole('region', { name: 'Total do mês' })).not.toBeInTheDocument();
  });

  it('shows the month, the count and when it is paid', async () => {
    renderPage();
    await loaded();

    expect(gauge()).toHaveTextContent('R$ 210,00');
    expect(gauge()).toHaveTextContent('6h em 2 dias');
    expect(tab(/^Plantões/)).toHaveTextContent('Plantões2');
    expect(await screen.findByText('Cai em 05/01, em 18 dias')).toBeInTheDocument();
  });

  it('exports the CSV of the month shown, not the current one', async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));

    fireEvent.click(inMenu().getByRole('button', { name: /CSV/ }));

    await waitFor(() => expect(exportParams()).toMatchObject({ month: 11, year: 2026 }));
  });

  it('exports the PDF of the month shown, not the current one', async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));

    fireEvent.click(inMenu().getByRole('button', { name: /PDF/ }));

    await waitFor(() =>
      expect(mocks.exportPdf).toHaveBeenCalledWith(
        expect.objectContaining({ month: 1, year: 2027, ownerName: 'Lia' })
      )
    );
  });

  it('takes the name of a removed company from the records to the PDF', async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: /^Outubro de 2026/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^Oficina Marés \(removida\):/ }));

    fireEvent.click(inMenu().getByRole('button', { name: /PDF/ }));

    await waitFor(() =>
      expect(mocks.exportPdf).toHaveBeenCalledWith(
        expect.objectContaining({ companyId: 'mares', companyName: 'Oficina Marés' })
      )
    );
  });

  it('shows the error and retries the list', async () => {
    const state = { isDown: true };
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url === '/overtime/' && state.isDown) throw new Error('down');
      return answerOvertime()(config);
    });
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as horas extras.'
    );
    expect(screen.queryByRole('region', { name: 'Total do mês' })).not.toBeInTheDocument();
    expect(tab(/^Plantões/)).toHaveTextContent(/^Plantões$/);

    state.isDown = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await loaded()).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('filters gauge, table and total by company', async () => {
    renderPage();
    await loaded();

    fireEvent.click(await screen.findByRole('button', { name: /^Ateliê Cambuí:/ }));

    await waitFor(() => expect(gauge()).toHaveTextContent('R$ 70,00'));
    expect(
      screen.getByRole('button', { name: 'Remover filtro Ateliê Cambuí' })
    ).toBeInTheDocument();
    expect(tab(/^Plantões/)).toHaveTextContent('Plantões1');

    const table = await openList();
    expect(within(table).queryByText('Estúdio Farol')).not.toBeInTheDocument();
    expect(within(table).getAllByRole('row').at(-1)).toHaveTextContent(
      'Total do mês · Ateliê Cambuí'
    );
    expect(screen.getByTestId('list-summary')).toHaveTextContent(
      '2h · R$ 70,00 · salário de janeiro'
    );

    fireEvent.click(inMenu().getByRole('button', { name: /CSV/ }));
    await waitFor(() => expect(exportParams()).toMatchObject({ companyId: 'cambui' }));

    fireEvent.click(screen.getByRole('button', { name: 'Remover filtro Ateliê Cambuí' }));
    expect(screen.queryByRole('button', { name: /^Remover filtro/ })).not.toBeInTheDocument();
    expect(tab(/^Plantões/)).toHaveFocus();
    expect(within(screen.getByRole('table')).getByText('Estúdio Farol')).toBeInTheDocument();
  });

  it('drops the filter when the filtered company is removed', async () => {
    renderPage();
    await loaded();
    fireEvent.click(await screen.findByRole('button', { name: /^Ateliê Cambuí:/ }));
    await waitFor(() => expect(gauge()).toHaveTextContent('R$ 70,00'));

    const fab = within(screen.getByTestId('fab Empresas'));
    fireEvent.click(fab.getByRole('button', { name: /Remover a empresa "Ateliê Cambuí"/ }));

    await waitFor(() => expect(gauge()).toHaveTextContent('R$ 210,00'));
    expect(screen.queryByRole('button', { name: /^Remover filtro/ })).not.toBeInTheDocument();
  });

  it('opens the list from the default day without marking it, focusing the tab', async () => {
    renderPage();
    await loaded();

    fireEvent.click(screen.getByRole('button', { name: 'Ver na lista' }));

    expect(tab(/^Plantões/)).toHaveAttribute('aria-selected', 'true');
    expect(tab(/^Plantões/)).toHaveFocus();
    await screen.findByRole('table');
    expect(screen.queryByText('dia escolhido')).not.toBeInTheDocument();
  });

  it('opens the list marking the rows of a day picked in the calendar', async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: /^10 de dezembro:/ }));

    fireEvent.click(await screen.findByRole('button', { name: 'Ver na lista' }));

    const table = await screen.findByRole('table');
    const marked = within(table).getByText('dia escolhido').closest('tr');
    expect(marked).toHaveTextContent('10/12/2026');
  });

  it('gives every tab a panel to control, showing only the current one', async () => {
    renderPage();
    await loaded();

    for (const name of [/^Ritmo/, /^Plantões/]) {
      fireEvent.mouseDown(tab(name));
      const panels = screen
        .getAllByRole('tab')
        .map((item) => document.getElementById(item.getAttribute('aria-controls')!));
      expect(panels).not.toContain(null);
      expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
      expect(screen.getByRole('tabpanel')).toHaveAttribute(
        'id',
        tab(name).getAttribute('aria-controls')!
      );
    }
  });

  it('offers to register on an empty month of the list', async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));
    fireEvent.mouseDown(tab(/^Plantões/));

    expect(await screen.findByText('Nenhuma hora extra em janeiro')).toBeInTheDocument();
    expect(screen.queryByTestId('list-summary')).not.toBeInTheDocument();
  });

  it('offers PDF and CSV in the mobile actions', async () => {
    renderPage();
    await loaded();

    const [action] = mocks.header.mock.lastCall![0].fabActions;
    expect(action).toMatchObject({
      label: 'Exportar',
      dialogTitle: 'Exportar',
      dialogDescription: 'Horas extras de dezembro de 2026',
    });
    const fab = within(screen.getByTestId('fab Exportar'));
    expect(fab.getByRole('button', { name: 'PDF (relatório)' })).toBeInTheDocument();
    fireEvent.click(fab.getByRole('button', { name: 'CSV (planilha)' }));
    await waitFor(() => expect(exportParams()).toMatchObject({ month: 12 }));
  });

  it.each([
    [390, ['gauge', 'Calendário', 'Sáb, 12 de dez', 'Ritmo do mês', 'Mês a mês']],
    [800, ['gauge', 'Ritmo do mês', 'Mês a mês', 'Calendário', 'Sáb, 12 de dez']],
    [1280, ['gauge', 'Ritmo do mês', 'Mês a mês', 'Calendário', 'Sáb, 12 de dez']],
  ])('orders the blocks at %ipx', async (width, expected) => {
    window.innerWidth = width;
    mocks.request.mockImplementation(answerOvertime(HISTORY));
    renderPage();
    await loaded();

    const blocks = [gauge(), ...screen.getAllByRole('heading', { level: 2 })];
    const names = blocks.map((block) => (block === gauge() ? 'gauge' : block.textContent));
    const order = [...blocks]
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map((block) => names[blocks.indexOf(block)]);
    expect(order).toEqual(expected);
  });
});
