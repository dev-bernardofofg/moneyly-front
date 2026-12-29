import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DevicePanel } from './device-panel';

const mocks = vi.hoisted(() => ({
  push: {} as Record<string, unknown>,
  pwa: {} as Record<string, unknown>,
  theme: {} as Record<string, unknown>,
  enable: vi.fn(),
  disable: vi.fn(),
  install: vi.fn(),
}));

vi.mock('@/contexts/push-provider', () => ({ usePushNotifications: () => mocks.push }));
vi.mock('@/contexts/pwa-install-provider', () => ({ usePwaInstall: () => mocks.pwa }));
vi.mock('next-themes', () => ({ useTheme: () => mocks.theme }));

const HINT = 'O aviso vem sem valores na tela bloqueada.';

const setPush = (overrides: Record<string, unknown> = {}) => {
  mocks.push = {
    status: 'default',
    pending: null,
    isEnabled: false,
    isConfigured: true,
    enable: mocks.enable,
    disable: mocks.disable,
    ...overrides,
  };
};

const setPwa = (overrides: Record<string, unknown> = {}) => {
  mocks.pwa = {
    state: 'unavailable',
    isInstalling: false,
    install: mocks.install,
    ...overrides,
  };
};

const toggle = () => screen.getByRole('switch', { name: 'Notificações' });

const [pushStatus, installStatus, installAnnouncer] = [0, 1, 2];
const status = (position: number) => screen.getAllByRole('status')[position];

beforeEach(() => {
  setPush();
  setPwa();
  mocks.theme = { theme: 'system', resolvedTheme: 'dark', setTheme: vi.fn() };
  mocks.install.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('DevicePanel appearance', () => {
  it.each([
    ['system', 'dark', 'Segue o sistema, hoje escuro'],
    ['system', 'light', 'Segue o sistema, hoje claro'],
    ['light', 'light', 'Sempre claro'],
    ['dark', 'dark', 'Sempre escuro'],
  ])('describes theme %s resolved as %s', (theme, resolvedTheme, text) => {
    mocks.theme = { theme, resolvedTheme, setTheme: vi.fn() };

    render(<DevicePanel />);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Aparência' })).toBeInTheDocument();
  });
});

describe('DevicePanel notifications', () => {
  it.each([
    {
      name: 'checking',
      push: { status: 'checking' },
      text: 'Verificando…',
      hint: HINT,
      checked: 'false',
      disabled: true,
    },
    {
      name: 'enabled',
      push: { status: 'granted', isEnabled: true },
      text: 'Ativas neste dispositivo',
      hint: HINT,
      checked: 'true',
      disabled: false,
    },
    {
      name: 'off',
      push: {},
      text: 'Desligadas',
      hint: HINT,
      checked: 'false',
      disabled: false,
    },
    {
      name: 'denied',
      push: { status: 'denied' },
      text: 'Bloqueadas no navegador',
      hint: 'Libere no cadeado da barra de endereço.',
      checked: 'false',
      disabled: true,
    },
    {
      name: 'unsupported',
      push: { status: 'unavailable' },
      text: 'Indisponível neste navegador',
      hint: 'Tente em outro navegador.',
      checked: 'false',
      disabled: true,
    },
    {
      name: 'without Firebase',
      push: { status: 'checking', isConfigured: false },
      text: 'Indisponível neste navegador',
      hint: 'Tente em outro navegador.',
      checked: 'false',
      disabled: true,
    },
  ])('shows the $name state', ({ push, text, hint, checked, disabled }) => {
    setPush(push);

    render(<DevicePanel />);

    expect(status(pushStatus)).toHaveTextContent(text);
    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(toggle()).toHaveAttribute('aria-checked', checked);
    // Sempre aria-disabled: com disabled, quem estava na chave perderia o foco.
    expect(toggle()).toHaveAttribute('aria-disabled', String(disabled));
    expect(toggle()).not.toHaveAttribute('disabled');
  });

  it.each([
    ['enable', false, 'Ativando…', 'false'],
    ['disable', true, 'Desativando…', 'true'],
    // O hook já esqueceu o FID e ainda espera o back responder.
    ['disable', false, 'Desativando…', 'true'],
  ])('holds the switch while %s is running', (pending, isEnabled, text, checked) => {
    setPush({ status: 'granted', pending, isEnabled });

    render(<DevicePanel />);
    fireEvent.click(toggle());

    expect(status(pushStatus)).toHaveTextContent(text);
    expect(toggle()).toHaveAttribute('aria-checked', checked);
    // aria-disabled em vez de disabled: o foco fica na chave até terminar.
    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
    expect(toggle()).toHaveAttribute('aria-busy', 'true');
    expect(mocks.enable).not.toHaveBeenCalled();
    expect(mocks.disable).not.toHaveBeenCalled();
  });

  it('asks an iPhone to install first', () => {
    setPush({ status: 'unavailable' });
    setPwa({ state: 'ios' });

    render(<DevicePanel />);

    expect(status(pushStatus)).toHaveTextContent('Disponível depois de instalar o app');
    expect(screen.getByText('No iPhone, instale o app primeiro.')).toBeInTheDocument();
    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
  });

  it('explains the disabled switch', () => {
    setPush({ status: 'denied' });

    render(<DevicePanel />);

    expect(toggle()).toHaveAccessibleDescription(
      'Bloqueadas no navegador Libere no cadeado da barra de endereço.'
    );
  });

  it.each([
    ['denied', 'Bloqueadas no navegador'],
    ['unavailable', 'Indisponível neste navegador'],
  ])('keeps the focus when turning on ends %s', (result, text) => {
    setPush({ pending: 'enable' });
    const { rerender } = render(<DevicePanel />);
    toggle().focus();

    setPush({ status: result });
    rerender(<DevicePanel />);
    fireEvent.click(toggle());

    expect(status(pushStatus)).toHaveTextContent(text);
    expect(toggle()).not.toHaveAttribute('disabled');
    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
    expect(toggle()).toHaveAttribute('aria-busy', 'false');
    expect(toggle()).toHaveFocus();
    expect(mocks.enable).not.toHaveBeenCalled();
    expect(mocks.disable).not.toHaveBeenCalled();
  });

  it('says it is still checking while the silent registration runs', () => {
    setPush({ status: 'granted', isSyncing: true });
    render(<DevicePanel />);

    expect(status(pushStatus)).toHaveTextContent('Verificando…');
    fireEvent.click(toggle());

    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
    expect(mocks.enable).not.toHaveBeenCalled();
  });

  it('calls enable and disable', () => {
    render(<DevicePanel />);
    fireEvent.click(toggle());
    expect(mocks.enable).toHaveBeenCalledTimes(1);
    expect(mocks.disable).not.toHaveBeenCalled();
    cleanup();

    setPush({ status: 'granted', isEnabled: true });
    render(<DevicePanel />);
    fireEvent.click(toggle());
    expect(mocks.disable).toHaveBeenCalledTimes(1);
    expect(mocks.enable).toHaveBeenCalledTimes(1);
  });
});

describe('DevicePanel install', () => {
  it.each([
    ['checking', 'Verificando…', null],
    ['available', 'Abre direto pelo ícone', 'Instalar'],
    ['ios', 'No iPhone são três toques', 'Como instalar'],
    ['installed', 'Instalado neste dispositivo', null],
    ['unavailable', 'O navegador não ofereceu instalação', null],
  ])('shows the %s state', (state, text, action) => {
    setPwa({ state });

    render(<DevicePanel />);

    expect(status(installStatus)).toHaveTextContent(text);
    const buttons = screen.queryAllByRole('button', { name: /instalar/i });
    expect(buttons.map((button) => button.textContent)).toEqual(action ? [action] : []);
  });

  it('installs and keeps the focus in the row', async () => {
    setPwa({ state: 'available' });
    render(<DevicePanel />);
    const button = screen.getByRole('button', { name: 'Instalar' });
    button.focus();

    fireEvent.click(button);

    expect(mocks.install).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(status(installStatus)).toHaveFocus());
  });

  it('ignores a second tap while installing', () => {
    setPwa({ state: 'available', isInstalling: true });
    render(<DevicePanel />);
    const button = screen.getByRole('button', { name: 'Instalando…' });

    fireEvent.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(mocks.install).not.toHaveBeenCalled();
  });

  it('announces that it is installing', () => {
    setPwa({ state: 'available' });
    const { rerender } = render(<DevicePanel />);
    const announcer = status(installAnnouncer);
    expect(announcer).toBeEmptyDOMElement();

    setPwa({ state: 'available', isInstalling: true });
    rerender(<DevicePanel />);

    expect(announcer).toHaveTextContent('Instalando…');
  });

  it('opens the iOS steps', () => {
    setPwa({ state: 'ios' });
    render(<DevicePanel />);

    fireEvent.click(screen.getByRole('button', { name: 'Como instalar' }));

    const dialog = screen.getByRole('dialog', { name: 'Instalar no iPhone' });
    expect(dialog).toHaveTextContent('1. Toque em Compartilhar no Safari');
    expect(dialog).toHaveTextContent('2. Escolha “Adicionar à Tela de Início”');
    expect(dialog).toHaveTextContent('3. Confirme em “Adicionar”');

    fireEvent.click(screen.getByRole('button', { name: 'Entendi' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
