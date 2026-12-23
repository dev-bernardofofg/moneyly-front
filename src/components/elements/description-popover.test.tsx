import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DescriptionPopover } from './description-popover';

afterEach(cleanup);

describe('DescriptionPopover', () => {
  it('opens the text when the button is pressed, which is what a tap does', () => {
    render(<DescriptionPopover text="Aluguel do apartamento" />);
    expect(screen.queryByText('Aluguel do apartamento')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver descrição' }));

    expect(screen.getByText('Aluguel do apartamento')).toBeInTheDocument();
  });

  it('closes on Escape so keyboard users are not trapped', () => {
    render(<DescriptionPopover text="Aluguel do apartamento" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver descrição' }));

    fireEvent.keyDown(screen.getByText('Aluguel do apartamento'), { key: 'Escape' });

    expect(screen.queryByText('Aluguel do apartamento')).not.toBeInTheDocument();
  });
});
