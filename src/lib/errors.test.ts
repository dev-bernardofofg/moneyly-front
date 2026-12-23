import type { CustomAxiosError } from '@/types/error.type';
import type { FieldValues, UseFormSetError } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import {
  extractApiErrorMessage,
  getErrorMessage,
  getFieldError,
  setFormFieldErrors,
} from './errors';

const asError = (value: unknown) => value as CustomAxiosError;

describe('extractApiErrorMessage', () => {
  it('prefers the error text, then the message, then the nested detail', () => {
    expect(extractApiErrorMessage({ error: 'Falhou', message: 'Outro' })).toBe('Falhou');
    expect(extractApiErrorMessage({ message: 'Outro' })).toBe('Outro');
    expect(extractApiErrorMessage({ details: { message: 'Detalhe' } })).toBe('Detalhe');
  });

  it.each([undefined, null, 'gateway timeout', 42, {}])(
    'falls back to a generic text for %j',
    (data) => {
      expect(extractApiErrorMessage(data)).toBe('Erro inesperado');
    }
  );
});

describe('getErrorMessage', () => {
  it('shows the API error first, then the detail, then the body message', () => {
    expect(getErrorMessage(asError({ data: { error: 'Falhou' } }))).toBe('Falhou');
    expect(getErrorMessage(asError({ data: { details: { message: 'Detalhe' } } }))).toBe('Detalhe');
    expect(getErrorMessage(asError({ data: { message: 'Corpo' } }))).toBe('Corpo');
  });

  it('does not crash when a gateway answers with plain text', () => {
    expect(getErrorMessage(asError({ data: 'Bad gateway', message: 'Falha de rede' }))).toBe(
      'Falha de rede'
    );
  });

  it('falls back to a generic text when there is nothing to show', () => {
    expect(getErrorMessage(asError({}))).toBe('Erro inesperado');
    expect(getErrorMessage(asError(undefined))).toBe('Erro inesperado');
  });
});

describe('field errors', () => {
  const error = asError({
    data: {
      details: [
        { name: 'email', message: 'E-mail inválido' },
        { name: 'name', message: '' },
      ],
    },
  });

  it('finds the message of one field', () => {
    expect(getFieldError(error, 'email')).toBe('E-mail inválido');
  });

  it('returns null for an unknown field, an empty message or non-list details', () => {
    expect(getFieldError(error, 'phone')).toBeNull();
    expect(getFieldError(error, 'name')).toBeNull();
    expect(getFieldError(asError({ data: { details: { message: 'x' } } }), 'email')).toBeNull();
  });

  it('marks only the form fields the API complained about', () => {
    const setError = vi.fn();

    setFormFieldErrors(error, setError as unknown as UseFormSetError<FieldValues>, [
      'email',
      'phone',
    ]);

    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('email', { message: 'E-mail inválido' });
  });
});
