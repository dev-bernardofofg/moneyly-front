import { Dialog } from '@/components/ui/dialog';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertCompanyForm } from './upsert-company.form';
import type { IUpsertCompanyFormProps } from '@/types/forms.type';
import type { IMutationOptionsMock } from '@/types/routes-overtime.type';

const { createMutate, updateMutate, invalidate, saved } = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  invalidate: vi.fn(),
  saved: { onSuccess: () => {} },
}));

vi.mock('@/api/generated/hooks/companies/companies', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostCompanies: () => ({ isPending: false, mutate: createMutate }),
  usePutCompaniesId: (options: IMutationOptionsMock) => {
    saved.onSuccess = options.mutation.onSuccess;
    return { isPending: false, mutate: updateMutate };
  },
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: invalidate }),
}));

const company = { id: 'e1', name: 'Acme', hourlyRate: 2500 } as NonNullable<
  IUpsertCompanyFormProps['company']
>;

const renderForm = (props: IUpsertCompanyFormProps = {}) =>
  render(
    <Dialog>
      <UpsertCompanyForm {...props} />
    </Dialog>
  );

const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const submit = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }));

beforeEach(() => {
  createMutate.mockClear();
  updateMutate.mockClear();
  invalidate.mockClear();
});

afterEach(cleanup);

describe('UpsertCompanyForm', () => {
  it('sends the hourly rate in cents', async () => {
    renderForm();

    change('Nome da empresa', 'Acme');
    change('Valor por hora', '4550');
    submit('Criar');

    await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(1));
    expect(createMutate.mock.calls[0]![0]).toEqual({ data: { name: 'Acme', hourlyRate: 4550 } });
  });

  it('refreshes the history after a change, because the shifts carry the name', () => {
    renderForm({ company });

    act(() => saved.onSuccess());

    const keys = invalidate.mock.calls.map(([filters]) => filters.queryKey[0]);
    expect(keys).toEqual(['/companies/', '/overtime/']);
  });

  it('keeps the stored rate when only the name changes', async () => {
    renderForm({ company });

    change('Nome da empresa', 'Acme Sul');
    submit('Atualizar');

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(updateMutate.mock.calls[0]![0]).toEqual({
      id: 'e1',
      data: { name: 'Acme Sul', hourlyRate: 2500 },
    });
  });
});
