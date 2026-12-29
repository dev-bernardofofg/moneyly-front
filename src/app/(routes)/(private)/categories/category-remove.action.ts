'use client';

import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import { useDeleteCategoriesDeleteId } from '@/api/generated/hooks/categories/categories';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type { ICategoryTile, IRemovalInput } from '@/types/routes-categories.type';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { REMOVED_MESSAGE, hiddenMessage } from './category.constant';
import { focusTile, isGlobalCategory } from './category.utils';

// Ocultar (do Moneyly) ou excluir (própria), com o foco indo para a que passou a ser a escolhida.
export const useCategoryRemoval = ({ categories, tiles, selectedId, onRemoved }: IRemovalInput) => {
  const queryClient = useQueryClient();
  const deletingIds = useRef(new Set<string>());
  const removedId = useRef<string | null>(null);

  const { mutate } = useDeleteCategoriesDeleteId({
    mutation: {
      onSuccess: (_, { id }) => {
        let message = REMOVED_MESSAGE;
        const removed = categories.find((category) => category.id === id);
        if (removed && isGlobalCategory(removed)) message = hiddenMessage(removed.name);
        toast.success(message);
        removedId.current = id;
        onRemoved(id);
        categoryDataQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: CustomAxiosError) => toastError(getErrorMessage(error)),
      onSettled: (_, __, { id }) => deletingIds.current.delete(id),
    },
  });

  // Só depois que o bloco removido sai da tela: antes disso o foco cairia nele de novo.
  useEffect(() => {
    if (!removedId.current) return;
    if (tiles.some((tile) => tile.id === removedId.current)) return;
    removedId.current = null;
    if (selectedId) focusTile(selectedId);
  });

  return ({ id }: ICategoryTile) => {
    // Até a lista voltar o bloco removido continua na tela, com o botão ativo.
    if (deletingIds.current.has(id) || removedId.current === id) return;
    deletingIds.current.add(id);
    mutate({ id });
  };
};
