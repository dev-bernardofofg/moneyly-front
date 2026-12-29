'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import { transactionsHref } from '@/lib/search-params';
import type { ICategoryActionsProps } from '@/types/routes-categories.type';
import { ArrowUpRight, EyeOff, PencilIcon, Trash2 } from 'lucide-react';
import Link from 'next/link';
import {
  HIDE_DESCRIPTION,
  HIDE_LABEL,
  REMOVE_DESCRIPTION,
  REMOVE_LABEL,
  RENAME_DESCRIPTION,
  RENAME_LABEL,
  SEE_ENTRIES_LABEL,
  actionName,
  seeEntriesOfLabel,
} from './category.constant';

export const CategoryActions = ({ tile, onRemove }: ICategoryActionsProps) => {
  const { id, name, isOwn } = tile;

  return (
    <div data-category-actions className="grid grid-cols-2 gap-2">
      <Button asChild className="col-span-2 h-11 md:h-[42px]">
        <Link href={transactionsHref({ category: id })} aria-label={seeEntriesOfLabel(name)}>
          {SEE_ENTRIES_LABEL}
          <ArrowUpRight aria-hidden className="size-4" />
        </Link>
      </Button>
      {!isOwn && (
        <ConfirmActionForm
          variant="active"
          icon={<EyeOff aria-hidden className="size-4" />}
          title={`${actionName(HIDE_LABEL, name)}?`}
          description={HIDE_DESCRIPTION}
          onConfirm={() => onRemove(tile)}
          trigger={
            <Button
              variant="outline"
              className="col-span-2 h-11 md:h-[42px]"
              aria-label={actionName(HIDE_LABEL, name)}
            >
              <EyeOff aria-hidden className="size-4" />
              {HIDE_LABEL}
            </Button>
          }
        />
      )}
      {isOwn && (
        <>
          <BaseDialog
            title={actionName(RENAME_LABEL, name)}
            description={RENAME_DESCRIPTION}
            trigger={
              <Button
                variant="outline"
                className="h-11 md:h-[42px]"
                aria-label={actionName(RENAME_LABEL, name)}
              >
                <PencilIcon aria-hidden className="size-4" />
                {RENAME_LABEL}
              </Button>
            }
          >
            <UpsertCategoryForm category={{ id, name }} />
          </BaseDialog>
          <ConfirmActionForm
            title={`${actionName(REMOVE_LABEL, name)}?`}
            description={REMOVE_DESCRIPTION}
            onConfirm={() => onRemove(tile)}
            trigger={
              <Button
                variant="outline"
                className="h-11 text-expense-strong md:h-[42px]"
                aria-label={actionName(REMOVE_LABEL, name)}
              >
                <Trash2 aria-hidden className="size-4" />
                {REMOVE_LABEL}
              </Button>
            }
          />
        </>
      )}
    </div>
  );
};
