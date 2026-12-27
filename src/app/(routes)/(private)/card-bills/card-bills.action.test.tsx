import { act, cleanup, renderHook } from '@testing-library/react';
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import type { HistoryBill } from '@/types/routes-card-bills.type';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCardBillsAction } from './card-bills.action';

const mocks = vi.hoisted(() => ({
  accounts: [] as { id: string; name: string; type: string; isActive: boolean }[],
  open: [] as { accountId: string; total: number; dueDate: string }[] | undefined,
  openTotal: 253583,
  openError: false,
  openRefetch: vi.fn(),
  histories: {} as Record<string, unknown>,
  // Cartão cujo histórico continua na tela enquanto o novo não chega.
  staleId: null as string | null,
}));

vi.mock('@/hooks/use-accounts', () => ({
  useAccounts: () => ({ accounts: mocks.accounts, isLoading: false, isError: false }),
}));
vi.mock('@/api/generated/hooks/overview/overview', () => ({
  useGetOverviewCardBills: () => ({
    data: mocks.open && { data: { total: mocks.openTotal, bills: mocks.open } },
    isLoading: false,
    isError: mocks.openError,
    refetch: mocks.openRefetch,
  }),
  useGetOverviewCardBillsHistory: ({ accountId }: { accountId: string }) => ({
    data: { data: mocks.histories[mocks.staleId || accountId] },
    isLoading: false,
    isError: false,
    isPlaceholderData: mocks.staleId !== null,
    refetch: vi.fn(),
  }),
}));

const INTER = '3f2b8c1e-5a4d-4e8a-9b1f-2c6d7e8f9a0b';
const NUBANK = '7a1c9d2e-3b4f-4a6c-8d5e-1f0a2b3c4d5e';
const GONE = '0d9e8f7a-6b5c-4d3e-9f1a-2b3c4d5e6f70';
const NOV = '2026-11-07T03:00:00.000Z';
const DEC = '2026-12-07T03:00:00.000Z';
const JAN = '2027-01-07T03:00:00.000Z';
const FEB = '2027-02-07T03:00:00.000Z';

const bill = (dueDate: string, status: HistoryBill['status']) => ({ dueDate, status });
const history = (accountId: string, bills: unknown[]) => ({
  accountId,
  bills,
  installmentItems: [],
});
const card = (id: string, name: string) => ({ id, name, type: 'credit_card', isActive: true });
const owed = (accountId: string, total: number, dueDate: string) => ({
  accountId,
  total,
  dueDate,
});

beforeEach(() => {
  mocks.accounts = [card(INTER, 'Inter'), card(NUBANK, 'Nubank')];
  mocks.open = [owed(INTER, 233637, JAN), owed(NUBANK, 19946, JAN)];
  mocks.openError = false;
  mocks.staleId = null;
  mocks.histories = {
    [INTER]: history(INTER, [
      bill(NOV, 'closed'),
      bill(DEC, 'closed'),
      bill(JAN, 'open'),
      bill(FEB, 'projected'),
    ]),
    [NUBANK]: history(NUBANK, [bill(DEC, 'closed'), bill(JAN, 'open')]),
  };
});

afterEach(() => {
  cleanup();
  mocks.openRefetch.mockClear();
  onUrlUpdate.mockClear();
});

const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
const render = (searchParams = '') =>
  renderHook(() => useCardBillsAction(), {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
        {children}
      </NuqsTestingAdapter>
    ),
  });
// O nuqs escreve a URL depois de um timer.
const flushUrl = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));
const lastUrl = () => onUrlUpdate.mock.lastCall?.[0];

describe('useCardBillsAction', () => {
  it('starts on the owed bill of the chosen card', () => {
    const { result } = render();

    expect(result.current.cardId).toBe(INTER);
    expect(result.current.owedDue).toBe(JAN);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
    expect(result.current.total).toBe(253583);
  });

  it('gives one tile per active card, with its owed bill', () => {
    mocks.accounts = [
      card(INTER, 'Inter'),
      { ...card('old', 'Antigo'), isActive: false },
      card('pj', 'PJ'),
    ];
    const { result } = render();

    expect(result.current.tiles.map((tile) => tile.id)).toEqual([INTER, 'pj']);
    expect(result.current.tiles[0]?.bill?.total).toBe(233637);
    expect(result.current.tiles[1]?.bill).toBeNull();
  });

  it('keeps the bill on screen when the owed one moves on', () => {
    const { result, rerender } = render();

    act(() => result.current.keepBill());
    mocks.open = [owed(INTER, 95934, FEB), owed(NUBANK, 199460, JAN)];
    rerender();

    expect(result.current.cardId).toBe(INTER);
    expect(result.current.owedDue).toBe(FEB);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('does not undo a later choice when a mark answers late', () => {
    const { result } = render();
    const lateKeep = result.current.keepBill;

    act(() => result.current.selectBill(DEC));
    act(() => lateKeep());

    expect(result.current.selectedBill?.dueDate).toBe(DEC);
  });

  it('does not bring the old card back when a mark answers after the switch', () => {
    const { result } = render();
    const lateKeep = result.current.keepBill;

    act(() => result.current.selectCard(NUBANK));
    act(() => lateKeep());

    expect(result.current.cardId).toBe(NUBANK);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('lets go of the chosen month when the card changes', () => {
    const { result } = render();

    act(() => result.current.selectBill(DEC));
    act(() => result.current.selectCard(NUBANK));
    expect(result.current.selectedBill?.dueDate).toBe(JAN);

    act(() => result.current.selectCard(INTER));
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('pins the default card when it is tapped before any choice', () => {
    const { result, rerender } = render();

    act(() => result.current.selectCard(INTER));
    mocks.open = [owed(INTER, 100, JAN), owed(NUBANK, 199460, JAN)];
    rerender();

    expect(result.current.cardId).toBe(INTER);
  });

  it('keeps the paid month when the current card is tapped again', () => {
    const { result, rerender } = render();

    act(() => result.current.keepBill());
    mocks.open = [owed(INTER, 95934, FEB), owed(NUBANK, 199460, JAN)];
    rerender();
    act(() => result.current.selectCard(INTER));

    expect(result.current.cardId).toBe(INTER);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('falls back to the owed bill when the chosen month is gone', () => {
    const { result, rerender } = render();

    act(() => result.current.selectBill(NOV));
    mocks.histories[INTER] = history(INTER, [bill(DEC, 'closed'), bill(JAN, 'open')]);
    rerender();

    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('reads the owed bill of the card still on screen while the next one loads', () => {
    mocks.open = [owed(INTER, 233637, JAN), owed(NUBANK, 19946, DEC)];
    const { result, rerender } = render();

    mocks.staleId = INTER;
    act(() => result.current.selectCard(NUBANK));
    rerender();

    expect(result.current.cardId).toBe(NUBANK);
    expect(result.current.owedDue).toBe(JAN);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('reports the failure of the open bills and tries again', () => {
    mocks.open = undefined;
    mocks.openError = true;
    const { result } = render();

    expect(result.current.billsError).toBe(true);
    expect(result.current.total).toBeNull();
    expect(result.current.owedDue).toBeNull();
    expect(result.current.tiles[0]?.bill).toBeNull();
    result.current.retryBills();
    expect(mocks.openRefetch).toHaveBeenCalled();
  });
});

describe('useCardBillsAction with the choice in the URL', () => {
  // O pago passa a devida para a seguinte: só a escolha presa segura a fatura na tela.
  const payAndMoveOn = (current: ReturnType<typeof render>) => {
    act(() => current.result.current.keepBill());
    mocks.open = [owed(INTER, 95934, FEB), owed(NUBANK, 199460, JAN)];
    current.rerender();
  };

  it('opens the card and the month of the URL', () => {
    const { result } = render(`?card=${NUBANK}&due=2026-12-07`);

    expect(result.current.cardId).toBe(NUBANK);
    expect(result.current.selectedBill?.dueDate).toBe(DEC);
  });

  it.each([GONE, 'lixo'])('opens the default card for the card %s', (card) => {
    const { result } = render(`?card=${card}&due=2026-12-07`);

    expect(result.current.cardId).toBe(INTER);
    // O mês era de outro cartão: não vale no padrão.
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('opens the owed bill for a month the card does not have', () => {
    const { result } = render(`?card=${NUBANK}&due=2026-11-07`);

    expect(result.current.cardId).toBe(NUBANK);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('writes the chosen month as a day, replacing the history entry', async () => {
    const { result } = render();

    act(() => result.current.selectBill(DEC));
    await flushUrl();

    expect(lastUrl()?.queryString).toBe(`?card=${INTER}&due=2026-12-07`);
    expect(lastUrl()?.options.history).toBe('replace');
  });

  it('changes the card and drops the month when another card is tapped', async () => {
    const { result } = render(`?card=${INTER}&due=2026-12-07`);

    act(() => result.current.selectCard(NUBANK));
    await flushUrl();

    expect(lastUrl()?.queryString).toBe(`?card=${NUBANK}`);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('pins the paid bill over a month the card does not have', () => {
    const current = render(`?card=${INTER}&due=2026-05-07`);

    payAndMoveOn(current);

    expect(current.result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('pins the paid bill when the card of the URL is gone', () => {
    const current = render(`?card=${GONE}&due=2026-12-07`);

    payAndMoveOn(current);

    expect(current.result.current.cardId).toBe(INTER);
    expect(current.result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('writes nothing when a mark answers after the screen is gone', async () => {
    const { result, unmount } = render();
    const lateKeep = result.current.keepBill;

    unmount();
    act(() => lateKeep());
    await flushUrl();

    expect(onUrlUpdate).not.toHaveBeenCalled();
  });
});
