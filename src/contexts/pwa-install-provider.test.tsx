import { InstallPWAButton } from '@/components/layout/install-pwa-button';
import { PwaInstallProvider, usePwaInstall } from '@/contexts/pwa-install-provider';
import { toastError } from '@/lib/toast';
import type { IInstallChoice } from '@/types/contexts.type';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/toast', () => ({ toastError: vi.fn() }));

const IPHONE_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  Reflect.deleteProperty(navigator, 'maxTouchPoints');
  Reflect.deleteProperty(navigator, 'standalone');
});

const Probe = () => {
  const { state, isInstalling, install } = usePwaInstall();
  return (
    <>
      <span data-testid="state">{state}</span>
      <span data-testid="installing">{String(isInstalling)}</span>
      <button type="button" onClick={install}>
        install
      </button>
    </>
  );
};

const renderProbe = () =>
  render(
    <PwaInstallProvider>
      <Probe />
    </PwaInstallProvider>
  );

const offerInstall = (
  outcome: IInstallChoice['outcome'],
  prompt = vi.fn().mockResolvedValue(undefined),
  userChoice: Promise<IInstallChoice> = Promise.resolve({ outcome })
) => {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice,
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
};

const clickInstall = async (name = 'install') => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

const state = () => screen.getByTestId('state').textContent;

describe('PwaInstallProvider', () => {
  it('keeps the prompt fired before any consumer mounts', () => {
    const { rerender } = render(<PwaInstallProvider>{null}</PwaInstallProvider>);

    const event = offerInstall('accepted');
    rerender(
      <PwaInstallProvider>
        <Probe />
      </PwaInstallProvider>
    );

    expect(state()).toBe('available');
    expect(event.defaultPrevented).toBe(true);
  });

  it('drops the prompt after a dismissal', async () => {
    renderProbe();
    const event = offerInstall('dismissed');

    await clickInstall();
    await clickInstall();

    expect(state()).toBe('unavailable');
    expect(event.prompt).toHaveBeenCalledTimes(1);
  });

  it('reports installed once the invitation is accepted, without waiting appinstalled', async () => {
    renderProbe();
    const event = offerInstall('accepted');

    await clickInstall();

    expect(state()).toBe('installed');
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('installing').textContent).toBe('false');
    expect(toastError).not.toHaveBeenCalled();
  });

  it('stays installing until the user answers', async () => {
    renderProbe();
    let answer: (choice: IInstallChoice) => void = () => {};
    const userChoice = new Promise<IInstallChoice>((resolve) => {
      answer = resolve;
    });
    offerInstall('accepted', vi.fn().mockResolvedValue(undefined), userChoice);

    await clickInstall();

    expect(screen.getByTestId('installing').textContent).toBe('true');
    expect(state()).toBe('available');

    await act(async () => {
      answer({ outcome: 'accepted' });
    });

    expect(screen.getByTestId('installing').textContent).toBe('false');
    expect(state()).toBe('installed');
  });

  it('warns and drops the prompt when the browser refuses to open it', async () => {
    renderProbe();
    offerInstall('accepted', vi.fn().mockRejectedValue(new Error('not allowed')));

    await clickInstall();

    expect(toastError).toHaveBeenCalledWith('Não foi possível instalar o app');
    expect(state()).toBe('unavailable');
    expect(screen.getByTestId('installing').textContent).toBe('false');
  });

  it('reports installed after appinstalled', () => {
    renderProbe();
    offerInstall('accepted');

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(state()).toBe('installed');
  });

  it('reports ios without a prompt', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_AGENT);

    renderProbe();

    expect(state()).toBe('ios');
  });

  it('reports ios for an iPad that presents itself as a Mac', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });

    renderProbe();

    expect(state()).toBe('ios');
  });

  it('reports installed in standalone mode', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query === '(display-mode: standalone)' }) as MediaQueryList
    );

    renderProbe();

    expect(state()).toBe('installed');
  });

  it('reports installed from the iOS home screen', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_AGENT);
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });

    renderProbe();

    expect(state()).toBe('installed');
  });

  it('is still checking on the server', () => {
    const html = renderToString(
      <PwaInstallProvider>
        <Probe />
      </PwaInstallProvider>
    );

    expect(html).toContain('checking');
  });

  it('shows the install button only while the browser offers it', async () => {
    render(
      <PwaInstallProvider>
        <InstallPWAButton />
      </PwaInstallProvider>
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    offerInstall('dismissed');
    await clickInstall('Instalar app');

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('throws outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Probe />)).toThrow('usePwaInstall must be used within PwaInstallProvider');
  });
});
