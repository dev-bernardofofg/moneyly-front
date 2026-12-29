'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { DialogClose } from '@/components/ui/dialog';
import type { IDialogFormFooterProps } from '@/types/components-forms.type';

export const DialogFormFooter = ({
  submitLabel,
  isLoading,
  hideCancel,
  hideSubmit,
}: IDialogFormFooterProps) => {
  return (
    <div className="flex items-center justify-end gap-2 pt-2">
      {!hideCancel && (
        <DialogClose asChild>
          <BaseButton type="button" variant="outline" className="min-w-24">
            Cancelar
          </BaseButton>
        </DialogClose>
      )}
      {!hideSubmit && (
        <BaseButton type="submit" className="min-w-28" isLoading={isLoading}>
          {submitLabel}
        </BaseButton>
      )}
    </div>
  );
};
