import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

afterEach(cleanup);

describe('overlay close buttons', () => {
  it('names the dialog close button in Portuguese', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Título</DialogTitle>
          <DialogDescription>Descrição</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  });

  it('names the sheet close button in Portuguese', () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>Título</SheetTitle>
          <SheetDescription>Descrição</SheetDescription>
        </SheetContent>
      </Sheet>
    );

    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  });
});
