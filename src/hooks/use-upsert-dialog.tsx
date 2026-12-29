'use client';

import { useDialogCloseGuard } from '@/components/portals/base-dialog';
import { getErrorMessage, setFormFieldErrors } from '@/lib/errors';
import { CustomAxiosError } from '@/types/error.type';
import { DialogClose } from '@/components/ui/dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { FieldValues, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import type { ZodType } from 'zod';
import type { IUseUpsertDialogOptions, IZodDefWithTypeName } from '@/types/hooks.type';

/**
 * Boilerplate único dos forms upsert em dialog: form RHF+zod, fechar dialog
 * (DialogClose escondido), invalidação de cache e tratamento de erro padrão.
 * Substitui a duplicação de closeRef/mutations gêmeas/onError espalhada.
 */
export const useUpsertDialog = <TForm extends FieldValues>({
  schema,
  defaultValues,
  invalidateKeys,
  errorFields,
  successMessage,
  onSaved,
}: IUseUpsertDialogOptions<TForm>) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const queryClient = useQueryClient();

  const form = useForm<TForm>({
    resolver: zodResolver(schema as ZodType<TForm, IZodDefWithTypeName, TForm>),
    defaultValues,
  });

  // Bloqueia fechar o dialog (X/Esc/fora) com alterações não salvas.
  const guard = useDialogCloseGuard();
  // Ler no render é o que assina isDirty: lido só no fechamento, o RHF devolve sempre false.
  const { isDirty } = form.formState;
  useEffect(() => {
    guard?.setGuard(() => !isDirty);
    return () => guard?.setGuard(null);
  }, [guard, isDirty]);

  const invalidate = () =>
    invalidateKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));

  const close = () => {
    // O reset() só chega ao isDirty no próximo render: sem isto, salvar pede confirmação.
    guard?.setGuard(null);
    if (onSaved) onSaved();
    else closeRef.current?.click();
  };

  // reset() sem argumento volta ao default do mount: a data padrão ficaria a do dia em que abriu.
  const onCreated = () => {
    toast.success(successMessage.create);
    invalidate();
    form.reset(defaultValues);
    close();
  };

  const onUpdated = () => {
    toast.success(successMessage.update);
    invalidate();
    form.reset(defaultValues);
    close();
  };

  const onError = (error: CustomAxiosError) => {
    toastError(getErrorMessage(error));
    setFormFieldErrors(error, form.setError, errorFields);
  };

  const DialogCloseHidden = () => <DialogClose ref={closeRef} className="hidden" />;

  return { form, closeRef, close, onCreated, onUpdated, onError, DialogCloseHidden };
};
