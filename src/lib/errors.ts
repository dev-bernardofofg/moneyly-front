import { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { CustomAxiosError, ErrorDetails } from '@/types/error.type';
import type { IErrorWithMessage } from '@/types/lib.type';

export const extractApiErrorMessage = (data: unknown): string => {
  if (!data || typeof data !== 'object') return 'Erro inesperado';
  const d = data as Record<string, unknown>;
  if (typeof d.error === 'string') return d.error;
  if (typeof d.message === 'string') return d.message;
  if (d.details && typeof d.details === 'object' && 'message' in d.details) {
    return String((d.details as Record<string, unknown>).message);
  }
  return 'Erro inesperado';
};

export const getErrorMessage = (error: CustomAxiosError) => {
  if (error?.data?.error) {
    return error.data.error;
  }

  if (error?.data?.details?.message) {
    return error.data.details.message;
  }

  // O interceptor repassa o corpo cru: gateway devolve string, e `in` lança em não-objeto.
  if (error?.data && typeof error.data === 'object' && 'message' in error.data) {
    return (error.data as IErrorWithMessage).message;
  }

  return error?.message || 'Erro inesperado';
};

export const setFormFieldErrors = <T extends FieldValues>(
  error: CustomAxiosError,
  setError: UseFormSetError<T>,
  fields: Path<T>[]
) => {
  fields.forEach((field) => {
    const fieldError = getFieldError(error, field as string);
    if (fieldError) setError(field, { message: fieldError });
  });
};

export const getFieldError = (error: CustomAxiosError, fieldName: string) => {
  const details = error?.data?.details;
  if (details && Array.isArray(details)) {
    const fieldError = details.find((detail: ErrorDetails) => detail.name === fieldName);
    return fieldError?.message || null;
  }
  return null;
};

// A mensagem de um erro de runtime é interna (nomes de propriedade, texto de lib): só o digest vai à tela.
export const describeBoundaryError = (fallback: string, digest?: string): string => {
  if (!digest) return fallback;
  return `${fallback} Código de suporte: ${digest}`;
};
