import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { PowerIcon, TrashIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import type { IConfirmActionFormProps } from '@/types/forms.type';

export const ConfirmActionForm = ({
  onConfirm,
  title,
  description,
  trigger,
  variant = 'default',
  isLoading,
  icon,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: IConfirmActionFormProps) => {
  let confirmIcon = <TrashIcon className="size-4" />;
  if (variant === 'active') confirmIcon = <PowerIcon className="size-4" />;
  if (icon) confirmIcon = <>{icon}</>;

  const [internalOpen, setInternalOpen] = useState(false);
  let isOpen = internalOpen;
  if (open !== undefined) isOpen = open;

  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleConfirm = () => {
    onConfirm();
    handleClose();
  };

  return (
    <BaseDialog
      title={title}
      description={description}
      trigger={trigger}
      open={isOpen}
      onOpenChange={setOpen}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <div className="flex items-center gap-2">
        <BaseButton variant="outline" className="w-full" onClick={handleClose}>
          <XIcon className="size-4" />
          Cancelar
        </BaseButton>
        <BaseButton
          variant={variant === 'active' ? 'default' : 'destructive'}
          className="w-full"
          onClick={handleConfirm}
          isLoading={isLoading}
        >
          {confirmIcon}
          Confirmar
        </BaseButton>
      </div>
    </BaseDialog>
  );
};
