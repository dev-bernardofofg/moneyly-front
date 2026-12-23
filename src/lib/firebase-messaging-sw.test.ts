import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const SW_SOURCE = readFileSync(
  path.resolve(import.meta.dirname, '../../public/firebase-messaging-sw.js'),
  'utf8'
);

const ORIGIN = 'https://app.example';

const clickNotification = async (url: string | undefined) => {
  let onClick: (event: unknown) => void = () => undefined;
  const openWindow = vi.fn(async () => undefined);
  const fakeSelf = {
    location: { href: `${ORIGIN}/firebase-messaging-sw.js?apiKey=k`, origin: ORIGIN },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      if (type === 'notificationclick') onClick = listener;
    },
    registration: { showNotification: vi.fn() },
    clients: { matchAll: async () => [], openWindow },
  };
  const firebase = {
    initializeApp: vi.fn(),
    messaging: () => ({ onBackgroundMessage: vi.fn() }),
  };

  vm.runInNewContext(SW_SOURCE, { self: fakeSelf, firebase, importScripts: vi.fn(), URL });

  const waits: Promise<unknown>[] = [];
  onClick({
    notification: { close: vi.fn(), data: url === undefined ? undefined : { url } },
    waitUntil: (promise: Promise<unknown>) => waits.push(promise),
  });
  await Promise.all(waits);

  return openWindow;
};

describe('firebase-messaging-sw.js notification click', () => {
  it('opens a path of the app', async () => {
    const openWindow = await clickNotification('/transactions');

    expect(openWindow).toHaveBeenCalledWith(`${ORIGIN}/transactions`);
  });

  it('falls back to the home page for an absolute URL of another origin', async () => {
    const openWindow = await clickNotification('https://evil.example/login');

    expect(openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });

  it('falls back to the home page for a protocol-relative URL', async () => {
    const openWindow = await clickNotification('//evil.example/login');

    expect(openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });

  it('opens the home page when the notification carries no URL', async () => {
    const openWindow = await clickNotification(undefined);

    expect(openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });
});
