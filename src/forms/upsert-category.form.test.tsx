import type { Category } from '@/api/generated';
import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Dialog } from '@/components/ui/dialog';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpsertCategoryForm } from './upsert-category.form';
import type {
  IMutationMockOptions,
  IShowMutationMockOptions,
  IUpsertCategoryFormProps,
} from '@/types/forms.type';

const { createMutate, updateMutate, showMutate, invalidateQueries, toastSuccess } = vi.hoisted(
  () => ({
    createMutate: vi.fn(),
    updateMutate: vi.fn(),
    showMutate: vi.fn(),
    invalidateQueries: vi.fn(),
    toastSuccess: vi.fn(),
  })
);

vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: vi.fn() } }));

vi.mock('@/api/generated/hooks/categories/categories', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePostCategoriesCreate: () => ({ isPending: false, mutate: createMutate }),
  usePutCategoriesUpdateId: (options: IMutationMockOptions) => {
    updateMutate.mockImplementation(options.mutation.onSuccess);
    return { isPending: false, mutate: updateMutate };
  },
  useGetCategoriesHidden: () => ({ data: { data: [{ id: 'h1', name: 'Lazer' }] } }),
  usePutCategoriesShowId: (options: IShowMutationMockOptions) => ({
    isPending: false,
    mutate: (variables: Pick<Category, 'id'>) => {
      showMutate(variables);
      options.mutation.onSuccess({ data: { name: 'Lazer' } });
    },
  }),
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
  showMutate.mockClear();
  invalidateQueries.mockClear();
  toastSuccess.mockClear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

  it('invalidates the screens that show the name', async () => {
    renderForm({ category });

    changeName('Feira');
    submit('Atualizar categoria');

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalled());
    const keys = invalidateQueries.mock.calls.map(([filters]) => filters.queryKey);
    for (const key of categoryDataQueryKeys()) expect(keys).toContainEqual(key);
  });

  it('offers to show a hidden category instead of creating it', async () => {
    renderForm();

    changeName('lazer ');

    expect(screen.getByRole('alert')).toHaveTextContent('Já existe Lazer nas ocultas.');
    await act(async () => {
      fireEvent.submit(screen.getByLabelText('Nome').closest('form')!);
    });
    expect(createMutate).not.toHaveBeenCalled();

    submit('Mostrar Lazer de novo');

    expect(showMutate).toHaveBeenCalledWith({ id: 'h1' });
    expect(toastSuccess).toHaveBeenCalledWith('Lazer voltou para a lista');
    const keys = invalidateQueries.mock.calls.map(([filters]) => filters.queryKey);
    for (const key of categoryDataQueryKeys()) expect(keys).toContainEqual(key);
  });

  it('ties the hidden name warning to the name field', () => {
    renderForm();
    const input = screen.getByLabelText('Nome');

    changeName('Lazer');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Já existe Lazer nas ocultas.');

    changeName('Lazer 2');

    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).not.toHaveAccessibleDescription();
  });

  it('does not rename to the name of a hidden category', async () => {
    renderForm({ category });

    changeName('Lazer');
    await act(async () => {
      fireEvent.submit(screen.getByLabelText('Nome').closest('form')!);
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Já existe Lazer nas ocultas.');
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it('closes without asking after showing it', async () => {
    const confirmDiscard = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmDiscard);
    render(
      <BaseDialog trigger={<button>Abrir</button>} title="Nova categoria">
        <UpsertCategoryForm />
      </BaseDialog>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    changeName('Lazer');

    submit('Mostrar Lazer de novo');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(confirmDiscard).not.toHaveBeenCalled();
  });

  it('does not send an empty name', async () => {
    renderForm();

    submit('Criar categoria');

    await waitFor(() => expect(screen.getByLabelText('Nome')).toBeInvalid());
    expect(createMutate).not.toHaveBeenCalled();
  });
});
