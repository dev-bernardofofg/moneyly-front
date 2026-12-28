import type { ICheckInFile } from '@/types/routes-check-in.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckInDropOverlay } from './check-in-drop-overlay';
import { CheckInFileTray } from './check-in-file-tray';
import { CheckInUploadStrip } from './check-in-upload-strip';
import { importPreview, readFile } from './check-in.fixtures';
import { createCheckInFile } from './check-in.helpers';

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useReducedMotion: () => motionPreference.reduced,
}));

const scrollIntoView = vi.fn();

beforeEach(() => {
  motionPreference.reduced = false;
  scrollIntoView.mockReset();
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(cleanup);

const checkInFile = (name: string, overrides: Partial<ICheckInFile> = {}): ICheckInFile => ({
  ...createCheckInFile(name, new File([], name)),
  ...overrides,
});

const accountOptions = (total: number) =>
  ['Banco A', 'Banco B', 'Cartão C', 'Cartão D', 'Banco E']
    .slice(0, total)
    .map((label) => ({ label, value: label }));

const renderTray = (files: ICheckInFile[], total = 2, busy = false) => {
  const onChooseAccount = vi.fn();
  const onRemove = vi.fn();
  render(
    <CheckInFileTray
      files={files}
      busy={busy}
      accountOptionsFor={() => accountOptions(total)}
      onChooseAccount={onChooseAccount}
      onRemove={onRemove}
      onFocusLost={vi.fn()}
    />
  );
  return { onChooseAccount, onRemove };
};

const itemOf = (name: string) => within(screen.getByRole('listitem', { name: `Arquivo ${name}` }));

describe('CheckInFileTray', () => {
  it('shows the first file being read and the others waiting', () => {
    renderTray([checkInFile('a.ofx'), checkInFile('b.ofx')]);

    expect(itemOf('a.ofx').getByText('lendo...')).toBeInTheDocument();
    expect(itemOf('b.ofx').getByText('na fila')).toBeInTheDocument();
  });

  describe('brings itself into view', () => {
    const tray = (files: ICheckInFile[]) => (
      <CheckInFileTray
        files={files}
        busy
        accountOptionsFor={() => []}
        onChooseAccount={vi.fn()}
        onRemove={vi.fn()}
        onFocusLost={vi.fn()}
      />
    );

    it('once per reading, not once per file', () => {
      const reading = checkInFile('a.ofx');
      const waiting = checkInFile('b.ofx');
      const { rerender } = render(tray([reading, waiting]));

      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
        block: 'nearest',
        behavior: 'smooth',
      });
      expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByRole('list'));

      const failed: ICheckInFile = { ...reading, status: 'failed', error: 'Sem resposta' };
      rerender(tray([failed, waiting]));
      rerender(tray([failed, { ...waiting, status: 'ready' }]));
      expect(scrollIntoView).toHaveBeenCalledTimes(1);

      rerender(tray([failed, { ...waiting, status: 'ready' }, checkInFile('c.ofx')]));
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it('without animation when the person asks for less motion', () => {
      motionPreference.reduced = true;
      render(tray([checkInFile('a.ofx')]));

      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
        block: 'nearest',
        behavior: 'auto',
      });
    });

    it('only when there is something being read', () => {
      render(tray([checkInFile('a.ofx', { status: 'needsAccount' })]));

      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('above the fixed button of the phone', () => {
      render(tray([checkInFile('a.ofx')]));

      expect(screen.getByRole('list')).toHaveClass('max-md:scroll-mb-24');
    });
  });

  it('keeps a long file name inside the card', () => {
    renderTray([checkInFile('a.ofx')]);

    // Sem coluna declarada, a grade cresce até o nome inteiro caber.
    expect(screen.getByRole('list')).toHaveClass('grid-cols-1');
  });

  it('leaves out files that were already read', () => {
    renderTray([checkInFile('a.ofx', { status: 'ready' })]);

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('offers one button per account for an unknown account', () => {
    const file = checkInFile('a.ofx', { status: 'needsAccount' });
    const { onChooseAccount, onRemove } = renderTray([file]);
    const item = itemOf('a.ofx');

    expect(item.getByText('De qual conta é? Da próxima vez eu já sei')).toBeInTheDocument();
    expect(item.queryByRole('combobox')).not.toBeInTheDocument();
    expect(item.getByRole('button', { name: 'Banco A' })).toBeInTheDocument();

    fireEvent.click(item.getByRole('button', { name: 'Banco B' }));
    expect(onChooseAccount).toHaveBeenCalledExactlyOnceWith(file, 'Banco B');

    fireEvent.click(item.getByRole('button', { name: 'Remover a.ofx' }));
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('a.ofx');
  });

  it('keeps the bill and the discarded rows in sight while the account is unknown', () => {
    const preview = importPreview([], {
      accountId: null,
      needsAccount: true,
      bill: { dueDate: '2026-12-10T15:00:00.000Z', total: 123400 },
      discardedRows: 2,
    });
    renderTray([readFile('fatura.pdf', preview)]);
    const item = itemOf('fatura.pdf');

    expect(item.getByText(/^venc\. 10\/12 · total R\$\s1\.234,00$/)).toBeInTheDocument();
    expect(
      item.getByText('2 linhas do arquivo ficaram de fora por valor ou data inválidos.')
    ).toBeInTheDocument();
  });

  it('keeps the buttons up to four accounts', () => {
    renderTray([checkInFile('a.ofx', { status: 'needsAccount' })], 4);

    expect(itemOf('a.ofx').getByRole('button', { name: 'Cartão D' })).toBeInTheDocument();
    expect(itemOf('a.ofx').queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('uses a select above four accounts', () => {
    renderTray([checkInFile('a.ofx', { status: 'needsAccount' })], 5);
    const item = itemOf('a.ofx');

    expect(item.getByRole('combobox', { name: 'Conta de a.ofx' })).toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Banco A' })).not.toBeInTheDocument();
  });

  it('points to the accounts page when no account accepts the file', () => {
    renderTray([checkInFile('a.ofx', { status: 'needsAccount' })], 0);
    const item = itemOf('a.ofx');

    expect(item.getByText('Nenhuma conta aceita este arquivo.')).toBeInTheDocument();
    expect(item.getByRole('link', { name: 'Criar em Contas' })).toHaveAttribute(
      'href',
      '/accounts'
    );
    expect(item.getByRole('button', { name: 'Remover a.ofx' })).toBeInTheDocument();
  });

  it('shows why a file failed and removes it', () => {
    const { onRemove } = renderTray([
      checkInFile('a.txt', { status: 'failed', error: 'Envie um arquivo .ofx ou .pdf.' }),
    ]);
    const item = itemOf('a.txt');

    expect(item.getByRole('alert')).toHaveTextContent('Envie um arquivo .ofx ou .pdf.');
    const remove = item.getByRole('button', { name: 'Remover a.txt' });
    expect(remove).toHaveTextContent(/^Remover$/);
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('a.txt');
  });

  it('locks the choices while busy', () => {
    renderTray([checkInFile('a.ofx', { status: 'needsAccount' })], 2, true);

    for (const button of itemOf('a.ofx').getAllByRole('button')) expect(button).toBeDisabled();
  });
});

describe('CheckInDropOverlay', () => {
  it('draws nothing while there is no drag', () => {
    const { container } = render(
      <CheckInDropOverlay count={null} busy={false} importing={false} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('says how many files are being dragged', () => {
    const { rerender } = render(<CheckInDropOverlay count={3} busy={false} importing={false} />);
    expect(screen.getByRole('status')).toHaveTextContent('Solte em qualquer lugar3 arquivos');

    rerender(<CheckInDropOverlay count={1} busy={false} importing={false} />);
    expect(screen.getByRole('status')).toHaveTextContent('Solte em qualquer lugar1 arquivo');
  });

  it('asks to wait while reading or saving, without the count', () => {
    const { rerender } = render(<CheckInDropOverlay count={3} busy importing={false} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Espere terminar de ler$/);

    rerender(<CheckInDropOverlay count={3} busy importing />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Espere terminar de salvar$/);
  });
});

describe('CheckInUploadStrip', () => {
  it('opens the file picker from its button', () => {
    const onPick = vi.fn();
    render(<CheckInUploadStrip onPick={onPick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Escolher arquivos' }));
    expect(onPick).toHaveBeenCalledOnce();
  });
});
