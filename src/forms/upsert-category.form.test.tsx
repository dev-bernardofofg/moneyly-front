import { getGetCategoriesQueryKey } from '@/api/generated/hooks/categories/categories';
import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';
import { Dialog } from '@/components/ui/dialog';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertCategoryForm } from './upsert-category.form';
import type { IMutationMockOptions, IUpsertCategoryFormProps } from '@/types/forms.type';

const { createMutate, updateMutate, invalidateQueries } = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostCategoriesCreate: () => ({ isPending: false, mutate: createMutate }),
  usePutCategoriesUpdateId: (options: IMutationMockOptions) => {
    updateMutate.mockImplementation(options.mutation.onSuccess);
    return { isPending: false, mutate: updateMutate };
  },
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries }),
}));

const category = { id: 'c1', name: 'Mercado' } as NonNullable<IUpsertCategoryFormProps['category']>;

const renderForm = (props: IUpsertCategoryFormProps = {}) =>
  render(
    <Dialog>
      <UpsertCategoryForm {...props} />
    </Dialog>
  );

const changeName = (value: string) =>
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value } });

const submit = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }));

beforeEach(() => {
  createMutate.mockClear();
  updateMutate.mockClear();
  invalidateQueries.mockClear();
});

afterEach(cleanup);

describe('UpsertCategoryForm', () => {
  it('creates a category with the typed name', async () => {
    renderForm();

    changeName('Alimentação');
    submit('Criar categoria');

    await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(1));
    expect(createMutate.mock.calls[0]![0]).toEqual({ data: { name: 'Alimentação' } });
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it('updates the category being edited', async () => {
    renderForm({ category });

    changeName('Feira');
    submit('Atualizar categoria');

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(updateMutate.mock.calls[0]![0]).toEqual({ id: 'c1', data: { name: 'Feira' } });
    expect(createMutate).not.toHaveBeenCalled();
  });

  it('refreshes the name wherever it shows, the money flow included', async () => {
    renderForm({ category });

    changeName('Feira');
    submit('Atualizar categoria');

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalled());
    const keys = invalidateQueries.mock.calls.map(([filters]) => filters.queryKey);
    expect(keys).toContainEqual(getGetCategoriesQueryKey());
    expect(keys).toContainEqual(getGetOverviewMoneyFlowQueryKey());
  });

  it('does not send an empty name', async () => {
    renderForm();

    submit('Criar categoria');

    await waitFor(() => expect(screen.getByLabelText('Nome')).toBeInvalid());
    expect(createMutate).not.toHaveBeenCalled();
  });
});
