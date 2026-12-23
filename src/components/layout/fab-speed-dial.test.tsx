import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Plus } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FabAction } from '@/types/components-layout.type';
import { FabSpeedDial } from './fab-speed-dial';

vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/hooks/use-hide-on-scroll', () => ({ useHideOnScroll: () => false }));

afterEach(cleanup);

const ACTIONS: FabAction[] = [
  { icon: Plus, label: 'Nova conta', href: '/accounts' },
  { icon: Plus, label: 'Nova despesa', dialogTitle: 'Despesa', children: <p>form</p> },
];

describe('FabSpeedDial', () => {
  it('keeps the actions out of the tab order while closed', () => {
    render(<FabSpeedDial actions={ACTIONS} />);

    expect(screen.getByTestId('fab-actions')).toHaveAttribute('inert');

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    expect(screen.getByTestId('fab-actions')).not.toHaveAttribute('inert');
  });

  it('names the dialog action button and exposes the expanded state', () => {
    render(<FabSpeedDial actions={ACTIONS} />);

    expect(screen.getByRole('button', { name: 'Nova despesa', hidden: true })).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Abrir menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);

    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('closes on Escape', () => {
    render(<FabSpeedDial actions={ACTIONS} />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeInTheDocument();
  });
});
