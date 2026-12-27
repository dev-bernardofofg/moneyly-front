import { act, cleanup, renderHook } from '@testing-library/react';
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
  mocks.accounts = [card('inter', 'Inter'), card('nubank', 'Nubank')];
  mocks.open = [owed('inter', 233637, JAN), owed('nubank', 19946, JAN)];
  mocks.openError = false;
  mocks.staleId = null;
  mocks.histories = {
    inter: history('inter', [
      bill(NOV, 'closed'),
      bill(DEC, 'closed'),
      bill(JAN, 'open'),
      bill(FEB, 'projected'),
    ]),
    nubank: history('nubank', [bill(DEC, 'closed'), bill(JAN, 'open')]),
  };
});

afterEach(() => {
  cleanup();
  mocks.openRefetch.mockClear();
});

const render = () => renderHook(() => useCardBillsAction());

describe('useCardBillsAction', () => {
  it('starts on the owed bill of the chosen card', () => {
    const { result } = render();

    expect(result.current.cardId).toBe('inter');
    expect(result.current.owedDue).toBe(JAN);
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
    expect(result.current.total).toBe(253583);
  });

  it('gives one tile per active card, with its owed bill', () => {
    mocks.accounts = [
      card('inter', 'Inter'),
      { ...card('old', 'Antigo'), isActive: false },
      card('pj', 'PJ'),
    ];
    const { result } = render();

    expect(result.current.tiles.map((tile) => tile.id)).toEqual(['inter', 'pj']);
    expect(result.current.tiles[0]?.bill?.total).toBe(233637);
    expect(result.current.tiles[1]?.bill).toBeNull();
  });

  it('keeps the bill on screen when the owed one moves on', () => {
    const { result, rerender } = render();

    act(() => result.current.keepBill());
    mocks.open = [owed('inter', 95934, FEB), owed('nubank', 199460, JAN)];
    rerender();

    expect(result.current.cardId).toBe('inter');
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

    act(() => result.current.selectCard('nubank'));
    act(() => lateKeep());

    expect(result.current.cardId).toBe('nubank');
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('lets go of the chosen month when the card changes', () => {
    const { result } = render();

    act(() => result.current.selectBill(DEC));
    act(() => result.current.selectCard('nubank'));
    expect(result.current.selectedBill?.dueDate).toBe(JAN);

    act(() => result.current.selectCard('inter'));
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('pins the default card when it is tapped before any choice', () => {
    const { result, rerender } = render();

    act(() => result.current.selectCard('inter'));
    mocks.open = [owed('inter', 100, JAN), owed('nubank', 199460, JAN)];
    rerender();

    expect(result.current.cardId).toBe('inter');
  });

  it('keeps the paid month when the current card is tapped again', () => {
    const { result, rerender } = render();

    act(() => result.current.keepBill());
    mocks.open = [owed('inter', 95934, FEB), owed('nubank', 199460, JAN)];
    rerender();
    act(() => result.current.selectCard('inter'));

    expect(result.current.cardId).toBe('inter');
    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('falls back to the owed bill when the chosen month is gone', () => {
    const { result, rerender } = render();

    act(() => result.current.selectBill(NOV));
    mocks.histories.inter = history('inter', [bill(DEC, 'closed'), bill(JAN, 'open')]);
    rerender();

    expect(result.current.selectedBill?.dueDate).toBe(JAN);
  });

  it('reads the owed bill of the card still on screen while the next one loads', () => {
    mocks.open = [owed('inter', 233637, JAN), owed('nubank', 19946, DEC)];
    const { result, rerender } = render();

    mocks.staleId = 'inter';
    act(() => result.current.selectCard('nubank'));
    rerender();

    expect(result.current.cardId).toBe('nubank');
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
