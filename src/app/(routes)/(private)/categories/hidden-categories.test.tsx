import type { Category } from '@/api/generated/hooks/moneylyAPI.schemas';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IHiddenCategoriesProps } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HiddenCategories } from './hidden-categories';

const { show, saving } = vi.hoisted(() => ({
  show: vi.fn(),
  saving: { current: undefined as string | undefined },
}));
vi.mock('@/hooks/use-show-category', () => ({
  useShowCategory: () => ({ show, showingId: saving.current }),
}));

afterEach(() => {
  cleanup();
  show.mockClear();
  saving.current = undefined;
});

const hidden = (name: string): Category => ({
  id: name,
  name,
  userId: null,
  isGlobal: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
});

const open = (extra: Partial<IHiddenCategoriesProps> = {}) => {
  const onRetry = vi.fn();
  render(
    <ul>
      <HiddenCategories
        hidden={[hidden('Lazer')]}
        hasError={false}
        spentById={new Map()}
        onRetry={onRetry}
        {...extra}
      />
    </ul>
  );
  const trigger = screen.getByRole('button');
  const summary = trigger.textContent;
  fireEvent.click(trigger);
  return { onRetry, summary, dialog: screen.getByRole('dialog', { name: 'Categorias ocultas' }) };
};

describe('HiddenCategories', () => {
  it('lists the hidden ones and shows one again, keeping the dialog open', () => {
    const { summary, dialog } = open({ spentById: new Map([['Lazer', 4500]]) });

    expect(summary).toContain('1 oculta');
    expect(summary).toContain('R$ 45 neste período');
    expect(
      within(dialog).getByText(FN_UTILS_NUMBERS.formatCurrency(4500).replace(/\s/g, ' '))
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mostrar Lazer de novo' }));
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ id: 'Lazer' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('ignores another click while it is saving, without dropping focus', () => {
    saving.current = 'Lazer';
    const { dialog } = open();
    const button = within(dialog).getByRole('button', { name: 'Mostrar Lazer de novo' });

    fireEvent.click(button);

    expect(show).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toBeEnabled();
  });

  it('still shows another category while one is saving', () => {
    saving.current = 'Lazer';
    const { dialog } = open({ hidden: [hidden('Lazer'), hidden('Saúde')] });
    const button = within(dialog).getByRole('button', { name: 'Mostrar Saúde de novo' });

    fireEvent.click(button);

    expect(show).toHaveBeenCalledWith(expect.objectContaining({ id: 'Saúde' }));
    expect(button).toHaveAttribute('aria-disabled', 'false');
  });

  it('invites to show again when there was no spending', () => {
    const { summary } = open({ hidden: [hidden('Lazer'), hidden('Saúde')] });

    expect(summary).toContain('2 ocultas');
    expect(summary).toContain('Mostrar de novo');
  });

  it('explains an empty list', () => {
    const { summary, dialog } = open({ hidden: [] });

    expect(summary).toBe('Ocultasnenhuma');
    expect(dialog).toHaveAccessibleDescription(
      'Nada oculto. Ao ocultar uma categoria do Moneyly, ela vem para cá.'
    );
  });

  it('shows a dash and the retry when the list failed', () => {
    const { summary, dialog, onRetry } = open({ hidden: null, hasError: true });

    expect(summary).toContain('—');
    expect(within(dialog).getByText('Não foi possível carregar as ocultas.')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows neither count nor empty words while loading', () => {
    render(
      <ul>
        <HiddenCategories hidden={null} hasError={false} spentById={new Map()} onRetry={vi.fn()} />
      </ul>
    );

    const trigger = screen.getByRole('button', { name: 'Ocultas, carregando' });
    expect(trigger).not.toHaveTextContent('nenhuma');
    expect(trigger).not.toHaveTextContent('—');
  });
});
