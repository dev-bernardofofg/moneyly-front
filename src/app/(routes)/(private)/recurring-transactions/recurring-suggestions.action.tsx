import {
  useGetRecurringTransactionsSuggestions,
  usePostRecurringTransactionsFromSuggestions,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { queryClient } from '@/contexts';
import { generateIdempotencyKey } from '@/lib/idempotency';
import { toastError } from '@/lib/toast';
import { CustomAxiosError } from '@/types/error.type';
import type { IIdempotencyKeyState } from '@/types/hooks.type';
import type {
  IRecurringSuggestionsAction,
  IRecurringSuggestionsOptions,
  ISuggestionChange,
  ISuggestionItem,
  ISuggestionPayload,
} from '@/types/routes-recurring-transactions.type';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { suggestionToCommitment } from './recurring-commitment.helpers';
import { CONFLICT_STATUS } from './recurring-transaction.constant';
import {
  batchErrorMessage,
  registeredLabel,
  toSuggestionPayload,
} from './recurring-suggestions.helpers';
import { useCommitmentNames } from './recurring-transaction.action';

export const useRecurringSuggestions = ({
  onRegistered,
}: IRecurringSuggestionsOptions = {}): IRecurringSuggestionsAction => {
  const [changes, setChanges] = useState<Record<string, ISuggestionChange>>({});
  // Uma chave por item: o back recusa o lote com duas iguais, e useIdempotencyKey dá uma por envio.
  const keys = useRef(new Map<string, IIdempotencyKeyState>());
  const names = useCommitmentNames();
  const { data, isPending, isError, fetchStatus, refetch } =
    useGetRecurringTransactionsSuggestions();

  const { mutate, isPending: isRegistering } = usePostRecurringTransactionsFromSuggestions({
    mutation: {
      // Pendente até a releitura: o que acabou de entrar não volta a ficar clicável.
      onSuccess: async (response, variables) => {
        toast.success(registeredLabel(response.data.length));
        await Promise.all(
          recurringDataQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey }))
        );
        // Removida a recorrente, a sugestão volta: a chave antiga devolveria o registro apagado.
        let sent: string[] = [];
        if (variables.data) sent = variables.data.items.map(({ type, key }) => `${type}:${key}`);
        sent.forEach((id) => keys.current.delete(id));
        setChanges((current) =>
          Object.fromEntries(Object.entries(current).filter(([id]) => !sent.includes(id)))
        );
        onRegistered?.();
      },
      onError: (error: CustomAxiosError) => {
        toastError(batchErrorMessage(error));
        if (error.status !== CONFLICT_STATUS) return;
        // Algo do lote já existe: sem reler, ele continuaria marcado e o 409 se repetiria.
        return Promise.all(
          recurringDataQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey }))
        );
      },
    },
  });

  let listed = data?.data;
  if (!listed) listed = [];
  const suggestions: ISuggestionItem[] = listed.map((source) => {
    const item = { ...suggestionToCommitment(source, names), source };
    const change = changes[item.id];
    if (change && change.amount !== undefined) item.amount = change.amount;
    return item;
  });

  const isSelected = (id: string) => {
    const change = changes[id];
    if (change && change.isSelected !== undefined) return change.isSelected;
    return suggestions.some((item) => item.id === id && item.source.isSuggested);
  };
  const chosen = suggestions.filter(({ id }) => isSelected(id));

  const keyFor = (id: string, payload: ISuggestionPayload) => {
    const signature = JSON.stringify(payload);
    let state = keys.current.get(id);
    if (!state || state.signature !== signature) {
      state = { key: generateIdempotencyKey(), signature };
      keys.current.set(id, state);
    }
    return state.key;
  };

  const register = () => {
    if (isRegistering || chosen.length === 0) return;
    const items = chosen.map((item) => {
      const payload = toSuggestionPayload(item);
      return { ...payload, idempotencyKey: keyFor(item.id, payload) };
    });
    mutate({ data: { items } });
  };

  // Releitura que falha com a lista na tela não a esconde.
  const hasError = !data && (isError || fetchStatus === 'paused');

  return {
    suggestions,
    chosen,
    isSelected,
    toggle: (id) =>
      setChanges((current) => ({
        ...current,
        [id]: { ...current[id], isSelected: !isSelected(id) },
      })),
    setAmount: (id, amount) =>
      setChanges((current) => ({ ...current, [id]: { ...current[id], amount } })),
    register,
    isRegistering,
    isLoading: isPending && !hasError,
    hasError,
    retry: () => {
      refetch();
    },
  };
};
