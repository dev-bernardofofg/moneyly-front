import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceWorkerRegister } from './service-worker-register';

const setReadyState = (state: DocumentReadyState) =>
  Object.defineProperty(document, 'readyState', { value: state, configurable: true });

describe('ServiceWorkerRegister', () => {
  const update = vi.fn(async () => undefined);
  const register = vi.fn(async () => ({ update }));

  beforeEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', { value: { register }, configurable: true });
  });

  afterEach(() => {
    vi.clearAllMocks();
    setReadyState('complete');
  });

  it('registers right away when the page has already loaded', async () => {
    setReadyState('complete');

    render(<ServiceWorkerRegister />);

    await vi.waitFor(() => expect(update).toHaveBeenCalled());
    expect(register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' });
  });

  it('waits for the load event while the page is still loading', async () => {
    setReadyState('loading');

    render(<ServiceWorkerRegister />);
    expect(register).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));

    await vi.waitFor(() => expect(register).toHaveBeenCalledOnce());
  });

  it('forces an update check so a stuck old worker gets replaced', async () => {
    setReadyState('complete');

    render(<ServiceWorkerRegister />);

    await vi.waitFor(() => expect(update).toHaveBeenCalledOnce());
  });
});
