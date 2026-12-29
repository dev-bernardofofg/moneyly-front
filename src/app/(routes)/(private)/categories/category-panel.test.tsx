import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICategoryPanelProps, IPlacesMockOptions } from '@/types/routes-categories.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryColumns, categoryTile } from './category.fixtures';
import { CategoryPanel } from './category-panel';

const { places } = vi.hoisted(() => ({
  places: {
    data: undefined as unknown,
    enabled: false as boolean | undefined,
    isLoading: false,
  },
}));

vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetOverviewInsightsPlaces: (_: unknown, options: IPlacesMockOptions) => {
    places.enabled = options.query.enabled;
    return { data: places.data, isLoading: places.isLoading };
  },
}));

beforeEach(() => {
  places.data = undefined;
  places.enabled = undefined;
  places.isLoading = false;
});
afterEach(cleanup);

const money = (cents: number) => FN_UTILS_NUMBERS.formatCurrency(cents).replace(/\s/g, ' ');

const show = (extra: Partial<ICategoryPanelProps> = {}) => {
  const props: ICategoryPanelProps = {
    tile: categoryTile(),
    periodId: 'p12',
    accounts: [],
    unposted: 0,
    selectableIds: ['p10', 'p12'],
    isLoading: false,
    valuesError: false,
    incomeError: false,
    onSelectPeriod: vi.fn(),
    onRetry: vi.fn(),
    onRemove: vi.fn(),
    onKeep: vi.fn(),
    ...extra,
  };
  const client = new QueryClient();
  const panel = (next: ICategoryPanelProps) => (
    <QueryClientProvider client={client}>
      <CategoryPanel {...next} />
    </QueryClientProvider>
  );
  const view = render(panel(props));
  const update = (next: Partial<ICategoryPanelProps>) =>
    view.rerender(panel({ ...props, ...next }));
  return { ...props, update };
};

const column = (month: string) =>
  screen.getByRole('button', { name: new RegExp(`^Ver ${month}:`) });

describe('CategoryPanel', () => {
  it('shows the amount, the average and the transactions link', () => {
    show();

    expect(screen.getByRole('heading', { name: 'Lazer' })).toBeInTheDocument();
    expect(screen.getByText('Do Moneyly, nome fixo')).toBeInTheDocument();
    expect(screen.getByText(money(61000))).toBeInTheDocument();
    expect(screen.getByText(`Sua média: ${money(40000)}`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver lançamentos de Lazer' })).toHaveAttribute(
      'href',
      '/transactions?category=fun'
    );
  });

  it('hides a Moneyly category, but never renames it', () => {
    const { onRemove, tile } = show();

    expect(screen.queryByRole('button', { name: /Renomear/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar Lazer' }));
    expect(screen.getByRole('dialog', { name: 'Ocultar Lazer?' })).toHaveAccessibleDescription(
      'Ela sai das listas de escolha. Os lançamentos continuam com ela, e dá para mostrar de novo quando quiser.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onRemove).toHaveBeenCalledWith(tile);
  });

  it('renames and removes an own category', () => {
    const { onRemove, tile } = show({ tile: categoryTile({ name: 'Pets', isOwn: true }) });

    expect(screen.getByText('Sua categoria')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Renomear Pets' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ocultar/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remover Pets' }));
    expect(screen.getByRole('dialog', { name: 'Remover Pets?' })).toHaveAccessibleDescription(
      'Só dá para remover uma categoria sem lançamentos. A remoção não tem volta.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onRemove).toHaveBeenCalledWith(tile);
  });

  it('shows a dash, never zero, when the incomes of an income category did not load', () => {
    show({
      tile: categoryTile({ kind: 'income', amount: null, deltaPct: null }),
      incomeError: true,
    });

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText(/Sem movimento/)).not.toBeInTheDocument();
    expect(screen.queryByText(money(0))).not.toBeInTheDocument();
  });

  it('changes the period from a column, only for the selectable ones', () => {
    const { onSelectPeriod } = show();

    expect(column('outubro')).toHaveAccessibleName(
      `Ver outubro: ${FN_UTILS_NUMBERS.formatCurrency(35000)}`
    );
    expect(column('dezembro')).toHaveAttribute('aria-pressed', 'true');
    expect(column('novembro')).toBeDisabled();
    fireEvent.click(column('outubro'));
    expect(onSelectPeriod).toHaveBeenCalledWith('p10');
    expect(screen.getByText('Out')).toBeInTheDocument();
    expect(screen.getByText('350')).toBeInTheDocument();
  });

  it('names a column that did not load as unavailable', () => {
    const columns = [{ ...categoryColumns[0]!, amount: null }];
    show({ tile: categoryTile({ kind: 'income', columns }) });

    expect(column('outubro')).toHaveAccessibleName('Ver outubro: valor indisponível');
  });

  it('tells a still category apart', () => {
    show({ tile: categoryTile({ amount: 0, deltaPct: null }) });

    expect(
      screen.getByText(`Sem movimento neste período · Sua média: ${money(40000)}`)
    ).toBeInTheDocument();
  });

  it('never calls still a category that moved on the other side', () => {
    show({ tile: categoryTile({ amount: 0, deltaPct: null, otherAmount: 12000 }) });

    expect(screen.queryByText(/Sem movimento/)).not.toBeInTheDocument();
    expect(screen.getByText(`Sua média: ${money(40000)}`)).toBeInTheDocument();
    expect(screen.getByText(`Também entrou ${money(12000)}`)).toBeInTheDocument();
  });

  it('says what it also spent on an income category', () => {
    show({ tile: categoryTile({ kind: 'income', otherAmount: 12000 }) });

    expect(screen.getByText(`+ ${money(61000)}`)).toBeInTheDocument();
    expect(screen.getByText(`Também saiu ${money(12000)}`)).toBeInTheDocument();
  });

  it('says there is nothing yet for a never used category', () => {
    show({ tile: categoryTile({ kind: 'unused', amount: 0, average: null, deltaPct: null }) });

    expect(screen.getByText('Nada lançado ainda')).toBeInTheDocument();
    expect(
      screen.getByText('O gráfico aparece no primeiro lançamento em Lazer.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver / })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ocultar Lazer' })).toBeInTheDocument();
  });

  it('keeps the actions when the values fail and retries without losing the focus', () => {
    const tile = categoryTile({ kind: 'unknown', amount: null, columns: [] });
    const { onRetry } = show({ tile, valuesError: true, periodId: null });

    expect(screen.getByText('Valores não carregaram')).toBeInTheDocument();
    expect(
      screen.getByText('Dá para ver, renomear e ocultar as categorias mesmo assim.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ocultar Lazer' })).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Tentar de novo' });
    retry.focus();
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalled();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).not.toBe(retry);
  });

  it('says the incomes failed on an income category and on an untyped one', () => {
    const tile = categoryTile({ kind: 'unknown', amount: null, columns: [] });
    const { onRetry } = show({ tile, incomeError: true });

    expect(screen.getByText('Não foi possível carregar as entradas.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalled();
    expect(screen.queryByText(money(0))).not.toBeInTheDocument();
  });

  it('does not show the incomes error on an expense category', () => {
    show({ incomeError: true });

    expect(screen.queryByText('Não foi possível carregar as entradas.')).not.toBeInTheDocument();
  });

  it('shows neither dash nor error while loading, and keeps the actions', () => {
    const tile = categoryTile({ kind: 'unknown', amount: null, columns: [] });
    show({ tile, isLoading: true, periodId: null });

    expect(screen.queryByText('—')).not.toBeInTheDocument();
    expect(screen.queryByText('Valores não carregaram')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ocultar Lazer' })).toBeInTheDocument();
  });

  it('shows where the money went in place of the columns', () => {
    places.data = { data: [{ name: 'Cine Exemplo', amount: 4000, count: 2 }] };
    show({ unposted: 2000 });

    expect(places.enabled).toBe(true);
    expect(screen.getByText('Onde foi')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Cine Exemplo/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Parcelas previstas/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Outros lugares/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver (outubro|dezembro)/ })).toBeNull();
  });

  it('shows the columns when there are no places', () => {
    places.data = { data: [] };
    show();

    expect(screen.queryByText('Onde foi')).not.toBeInTheDocument();
    expect(column('dezembro')).toBeInTheDocument();
  });

  it('holds the place of the blocks while the places load', () => {
    places.isLoading = true;
    show();

    expect(screen.queryByText('Onde foi')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver (outubro|dezembro)/ })).toBeNull();
  });

  it('does not ask for places without movement and keeps the columns', () => {
    show({ tile: categoryTile({ amount: 0, deltaPct: null }) });

    expect(places.enabled).toBe(false);
    expect(screen.queryByText('Onde foi')).not.toBeInTheDocument();
    expect(column('dezembro')).toBeInTheDocument();
  });

  it('shows the accounts an income came into', () => {
    show({
      tile: categoryTile({ kind: 'income' }),
      accounts: [{ key: 'a1', name: 'Conta Exemplo', amount: 61000 }],
    });

    expect(places.enabled).toBe(false);
    expect(screen.getByText('Em quais contas entrou')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Conta Exemplo/ })).toBeInTheDocument();
  });

  it('keeps the focus inside when the clicked column leaves', () => {
    const { update } = show();
    const clicked = column('outubro');
    clicked.focus();
    fireEvent.click(clicked);

    update({ tile: categoryTile({ kind: 'unused', amount: 0, average: null, deltaPct: null }) });

    expect(screen.getByRole('heading', { name: 'Lazer' }).closest('[aria-busy]')).toHaveFocus();
  });

  it('asks to keep the category when the panel is used', () => {
    const { onKeep } = show();

    fireEvent.focus(screen.getByRole('button', { name: 'Ocultar Lazer' }));

    expect(onKeep).toHaveBeenCalledWith('fun');
  });
});
