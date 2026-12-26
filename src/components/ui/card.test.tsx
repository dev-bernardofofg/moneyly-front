import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Card } from './card';

afterEach(cleanup);

describe('Card', () => {
  it('paints the card with glass', () => {
    render(<Card data-testid="card">x</Card>);

    expect(screen.getByTestId('card')).toHaveClass('glass');
    expect(screen.getByTestId('card')).not.toHaveClass('bg-card');
  });

  // O tooltip é position: fixed, e o backdrop-filter do cartão o prenderia.
  it('keeps an open tooltip outside the glass panel', () => {
    const { container } = render(
      <TooltipProvider>
        <Card>
          <Tooltip open>
            <TooltipTrigger>Dezembro</TooltipTrigger>
            <TooltipContent>Gastos</TooltipContent>
          </Tooltip>
        </Card>
      </TooltipProvider>
    );

    expect(document.querySelector('[data-radix-popper-content-wrapper]')).not.toBeNull();
    expect(container.querySelector('[data-radix-popper-content-wrapper]')).toBeNull();
  });
});
