import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { transferQueryKeys } from '@/api/transfer-query-keys';
import {
  getGetOverviewCardBillsHistoryQueryKey,
  getGetOverviewCardBillsQueryKey,
  getGetOverviewInsightsPlacesQueryKey,
  getGetOverviewInsightsQueryKey,
  getGetOverviewMoneyFlowQueryKey,
  getOverviewForecast,
} from '@/api/generated/hooks/overview/overview';
import {
  getGetRecurringTransactionsQueryKey,
  getGetRecurringTransactionsSuggestionsQueryKey,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import {
  getGetTransactionsQueryKey,
  getGetTransactionsSummaryQueryKey,
  usePostTransactionsImport,
  usePostTransactionsImportPreview,
} from '@/api/generated/hooks/transactions/transactions';
import { getPostCategoriesCreateMutationKey } from '@/api/generated/hooks/categories/categories';
import { getGetUserFinancialPeriodsQueryKey } from '@/api/generated/hooks/user/user';
import {
  getAccounts,
  getGetAccountsQueryKey,
  usePutAccountsId,
  usePutAccountsIdOpenBill,
} from '@/api/generated/hooks/accounts/accounts';
import { gaugeFill } from '@/components/cards/free-balance-gauge.helpers';
import { savingsBalance } from '@/components/cards/savings-yield.helpers';
import { useAccounts } from '@/hooks/use-accounts';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import { getErrorMessage } from '@/lib/errors';
import type { CustomAxiosError } from '@/types/error.type';
import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useReducer, useRef, useState } from 'react';
import type {
  ICheckInFile,
  IFreeBalanceChange,
  IFreeBalanceReading,
  IImportRowState,
  IOpenBillCheck,
  ISavingsCheck,
} from '@/types/routes-check-in.type';
import {
  accountsForFile,
  buildImportPayload,
  checkInReducer,
  checkInStage,
  confirmableFiles,
  createCheckInFile,
  isSupportedFile,
  keepFailedValues,
  listSalaryRows,
  mergeChecks,
  mergePreview,
  openBillCards,
  sortCardsFirst,
} from './check-in.helpers';
import { toast } from 'sonner';
import { UNSAVED_VALUES_WARNING } from './check-in.constant';
import { MAX_STATEMENT_BYTES, STATEMENT_TOO_LARGE_MESSAGE } from './check-in-upload.constant';
import { PENDING_VALUES_WARNING } from './check-in-pending.constant';
import { toBase64Url } from './import-statement.helpers';
import { dayOrNull } from './check-in-timeline.helpers';

const messageOf = (error: unknown) => getErrorMessage(error as CustomAxiosError);

const readFreeBalance = async (): Promise<IFreeBalanceReading | null> => {
  try {
    const { data } = await getOverviewForecast();
    const { freeBalance } = data;
    return { total: freeBalance.total, fill: gaugeFill(freeBalance) };
  } catch {
    return null;
  }
};

const readFreeBalanceTotal = async () => {
  const reading = await readFreeBalance();
  if (!reading) return null;
  return reading.total;
};

export const useCheckInAction = () => {
  const queryClient = useQueryClient();
  const { accounts, isLoading, isError, nameById, options } = useAccounts();
  const [files, dispatch] = useReducer(checkInReducer, []);
  const [balance, setBalance] = useState<IFreeBalanceChange | null>(null);
  // Arquivos como estavam ao confirmar; null = nada sendo gravado.
  const [submitted, setSubmitted] = useState<ICheckInFile[] | null>(null);
  // undefined = ainda não lido; null = leitura falhou.
  const before = useRef<number | null | undefined>(undefined);
  const nextId = useRef(0);
  const [savingsValues, setSavingsValues] = useState<Record<string, string>>({});
  const [savingsChecks, setSavingsChecks] = useState<ISavingsCheck[]>([]);
  const [openBillValues, setOpenBillValues] = useState<Record<string, string>>({});
  const [openBillChecks, setOpenBillChecks] = useState<IOpenBillCheck[]>([]);
  const preview = usePostTransactionsImportPreview();
  const confirm = usePostTransactionsImport();
  const updateAccount = usePutAccountsId();
  const updateOpenBill = usePutAccountsIdOpenBill();
  const creatingCategory = { mutationKey: getPostCategoriesCreateMutationKey() };
  const isCreatingCategory = useIsMutating(creatingCategory) > 0;

  // Caixinha não tem extrato para enviar nem frescor para mostrar.
  const activeAccounts = accounts.filter(
    (account) => account.isActive && account.type !== 'savings'
  );
  const savingsAccounts = accounts.filter(
    (account) => account.isActive && account.type === 'savings'
  );
  const cards = openBillCards(activeAccounts);
  const importing = submitted !== null;
  const busy = importing || files.some((file) => file.status === 'previewing');
  const isFinished = (current: ICheckInFile[]) =>
    !importing &&
    balance !== null &&
    current.every((file) => file.status === 'done' || file.status === 'failed');
  const finished = isFinished(files);
  // Enquanto grava, exceções e resumo ficam como no clique: só a linha da conta muda.
  let reviewedFiles = files;
  if (submitted) reviewedFiles = submitted;

  // Lida junto com a prévia: depois de gravar, a conta já avançou.
  const coveredBeforeOf = (accountId: string | null) => {
    const account = accounts.find(({ id }) => id === accountId);
    if (!account) return null;
    return dayOrNull(account.dataThrough);
  };

  const previewFile = async ({ id, source, content }: ICheckInFile, accountId?: string) => {
    if (!isSupportedFile(source.name)) {
      dispatch({ type: 'previewFailed', id, error: 'Envie um arquivo .ofx ou .pdf.' });
      return;
    }
    if (content == null && source.size > MAX_STATEMENT_BYTES) {
      dispatch({ type: 'previewFailed', id, error: STATEMENT_TOO_LARGE_MESSAGE });
      return;
    }
    try {
      let file: string;
      if (content != null) file = content;
      else file = toBase64Url(await source.arrayBuffer());
      const { data } = await preview.mutateAsync({ data: { file, accountId } });
      const coveredBefore = coveredBeforeOf(data.accountId);
      dispatch({ type: 'previewed', id, preview: data, content: file, coveredBefore });
    } catch (error) {
      dispatch({ type: 'previewFailed', id, error: messageOf(error) });
    }
  };

  const addFiles = async (selected: File[]) => {
    const added = selected.map((source) => createCheckInFile(String(nextId.current++), source));
    dispatch({ type: 'added', files: added });
    for (const file of added) await previewFile(file);
  };

  const chooseAccount = async (file: ICheckInFile, accountId: string) => {
    dispatch({ type: 'previewing', id: file.id });
    await previewFile(file, accountId);
  };

  const invalidateImportedData = () =>
    [
      getGetTransactionsQueryKey(),
      getGetTransactionsSummaryQueryKey(),
      getGetOverviewCardBillsQueryKey(),
      getGetOverviewCardBillsHistoryQueryKey(),
      // Marcar o salário muda a transação de período: gastos e a lista de períodos também mudam.
      getGetOverviewInsightsQueryKey(),
      getGetOverviewInsightsPlacesQueryKey(),
      getGetUserFinancialPeriodsQueryKey(),
      // Importar liga pagamentos às recorrentes e muda o que se repete.
      getGetRecurringTransactionsQueryKey(),
      getGetRecurringTransactionsSuggestionsQueryKey(),
      ...transferQueryKeys(),
    ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));

  // Depois da importação: as transferências do extrato já existem quando a data do saldo muda.
  const confirmSavings = async () => {
    const filled = savingsAccounts.flatMap((account) => {
      const value = savingsValues[account.id];
      return value ? [{ account, value }] : [];
    });
    if (filled.length === 0) return;

    // A lista do render é anterior à importação: movimento da caixinha recém-importado ficaria
    // fora da estimativa e viraria diferença falsa no resumo.
    const estimates = new Map<string, number | null>();
    try {
      const { data } = await getAccounts();
      data.forEach((account) => estimates.set(account.id, savingsBalance(account)));
    } catch {
      // Sem leitura nova não há estimativa confiável: o resumo só informa o saldo gravado.
    }

    const today = FN_UTILS_DATE.today();
    const checks: ISavingsCheck[] = [];
    for (const { account, value } of filled) {
      const informed = FN_UTILS_STRING.formatMoneyInputToCents(value);
      let estimated: number | null = null;
      const fresh = estimates.get(account.id);
      if (fresh !== undefined) estimated = fresh;
      const check: ISavingsCheck = {
        accountId: account.id,
        name: account.name,
        estimated,
        informed,
        error: null,
      };
      try {
        await updateAccount.mutateAsync({
          id: account.id,
          data: { openingBalance: informed, openingBalanceDate: today },
        });
      } catch (error) {
        check.error = messageOf(error);
      }
      checks.push(check);
    }

    setSavingsChecks((current) => mergeChecks(current, checks));
    setSavingsValues((current) => keepFailedValues(current, checks));
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
  };

  // Depois da importação: a fatura em PDF daquele vencimento apaga o valor informado.
  const confirmOpenBills = async () => {
    // Campo vazio mantém o valor anterior.
    const filled = cards.flatMap((card) => {
      const value = openBillValues[card.accountId];
      return value ? [{ card, value }] : [];
    });
    if (filled.length === 0) return;

    const checks: IOpenBillCheck[] = [];
    for (const { card, value } of filled) {
      const { accountId, name, dueDate } = card;
      const amount = FN_UTILS_STRING.formatMoneyInputToCents(value);
      const check: IOpenBillCheck = { accountId, name, amount, dueDate, error: null };
      try {
        const { data } = await updateOpenBill.mutateAsync({ id: accountId, data: { amount } });
        // Vale o vencimento em que o back gravou: a fatura pode ter fechado com a tela aberta.
        check.dueDate = data.dueDate;
      } catch (error) {
        check.error = messageOf(error);
      }
      checks.push(check);
    }

    setOpenBillChecks((current) => mergeChecks(current, checks));
    setOpenBillValues((current) => keepFailedValues(current, checks));
    // A invalidação da importação rodou antes da gravação; o histórico usa o valor informado.
    [
      getGetOverviewCardBillsQueryKey(),
      getGetOverviewCardBillsHistoryQueryKey(),
      getGetOverviewMoneyFlowQueryKey(),
      ...freeBalanceQueryKeys(),
    ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
  };

  const hasTypedValues =
    savingsAccounts.some((account) => savingsValues[account.id]) ||
    cards.some((card) => openBillValues[card.accountId]);

  const removeFile = (id: string) => {
    dispatch({ type: 'removed', id });
    // Sem mais o que confirmar, os campos do banco saem da tela com o que foi digitado.
    if (!finished && hasTypedValues && isFinished(files.filter((file) => file.id !== id))) {
      toast.warning(UNSAVED_VALUES_WARNING);
    }
  };

  const confirmAll = async () => {
    // A gravação usa as linhas de agora: a categoria sendo criada ainda não está nelas. Lido na
    // hora, porque o botão só desabilita no próximo render.
    if (queryClient.isMutating(creatingCategory) > 0) return;
    setSubmitted(files);
    try {
      // Numa nova tentativa o saldo já pode ter mudado: "antes" é sempre o da primeira leitura.
      if (before.current === undefined) before.current = await readFreeBalanceTotal();

      let confirmedAny = false;
      for (const [index, target] of sortCardsFirst(confirmableFiles(files), accounts).entries()) {
        const { id } = target;
        dispatch({ type: 'confirming', id });
        try {
          let file = target;
          // A prévia só enxerga o banco: transferência entre arquivos do lote só aparece depois
          // que a outra ponta entra, e confirmação parcial invalida transferOf e duplicateOf.
          if (index > 0 || balance !== null || target.status === 'confirmFailed') {
            const { data } = await preview.mutateAsync({
              data: { file: target.content!, accountId: target.preview!.accountId! },
            });
            dispatch({ type: 'refreshed', id, preview: data });
            file = mergePreview(target, data);
            if (file.status === 'review') continue;
          }

          const { data } = await confirm.mutateAsync({ data: buildImportPayload(file) });
          dispatch({ type: 'confirmed', id, result: data });
          confirmedAny = true;
        } catch (error) {
          dispatch({ type: 'confirmFailed', id, error: messageOf(error) });
        }
      }

      if (confirmedAny) {
        invalidateImportedData();
        await confirmSavings();
        await confirmOpenBills();
        const after = await readFreeBalance();
        setBalance({ before: before.current, after });
      } else if (hasTypedValues) {
        toast.warning(PENDING_VALUES_WARNING);
      }
    } finally {
      setSubmitted(null);
    }
  };

  return {
    files,
    reviewedFiles,
    stage: checkInStage(reviewedFiles, finished),
    // Sem as contas, a leitura não teria a cobertura de antes para guardar.
    canReceive: !busy && !finished && !isLoading && !isError && activeAccounts.length > 0,
    canConfirm: confirmableFiles(files).length > 0 && !isCreatingCategory,
    busy,
    importing,
    finished,
    balance,
    activeAccounts,
    salary: {
      rows: listSalaryRows(reviewedFiles),
      onChange: (id: string, externalId: string, salary: boolean) =>
        dispatch({ type: 'salaryChosen', id, externalId, salary }),
    },
    savings: {
      accounts: savingsAccounts,
      values: savingsValues,
      onChange: (accountId: string, value: string) =>
        setSavingsValues((current) => ({ ...current, [accountId]: value })),
    },
    savingsChecks,
    openBills: {
      cards,
      values: openBillValues,
      onChange: (accountId: string, value: string) =>
        setOpenBillValues((current) => ({ ...current, [accountId]: value })),
    },
    openBillChecks,
    accountsLoading: isLoading,
    accountsError: isError,
    accountOptionsFor: (file: ICheckInFile) => {
      const eligible = new Set(accountsForFile(file, activeAccounts).map(({ id }) => id));
      return options.filter((option) => eligible.has(option.value));
    },
    nameById,
    addFiles,
    chooseAccount,
    chooseCategory: (id: string, title: string, categoryId: string) =>
      dispatch({ type: 'categoryChosen', id, title, categoryId }),
    chooseMode: (id: string, externalId: string, mode: IImportRowState['mode']) =>
      dispatch({ type: 'modeChosen', id, externalId, mode }),
    removeFile,
    confirmAll,
    restart: () => {
      dispatch({ type: 'reset' });
      setBalance(null);
      before.current = undefined;
      setSavingsValues({});
      setSavingsChecks([]);
      setOpenBillValues({});
      setOpenBillChecks([]);
    },
  };
};
