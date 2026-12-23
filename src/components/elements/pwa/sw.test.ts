import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const SW_SOURCE = readFileSync(
  path.resolve(import.meta.dirname, '../../../../public/sw.js'),
  'utf8'
);

const loadServiceWorker = (cacheNames: string[]) => {
  const listeners = new Map<string, (event: any) => void>();
  const deleteCache = vi.fn(async () => true);
  const claim = vi.fn(async () => undefined);
  const skipWaiting = vi.fn(async () => undefined);
  const fakeSelf = {
    addEventListener: (type: string, listener: (event: any) => void) =>
      listeners.set(type, listener),
    skipWaiting,
    clients: { claim },
  };
  const fakeCaches = { keys: async () => cacheNames, delete: deleteCache };

  vm.runInNewContext(SW_SOURCE, { self: fakeSelf, caches: fakeCaches, console });

  const dispatchLifecycle = async (type: string) => {
    const waits: Promise<unknown>[] = [];
    listeners.get(type)?.({ waitUntil: (promise: Promise<unknown>) => waits.push(promise) });
    await Promise.all(waits);
  };

  return { listeners, deleteCache, claim, skipWaiting, dispatchLifecycle };
};

describe('sw.js', () => {
  it('does not intercept fetches, so navigation to / always goes to the network', () => {
    const { listeners } = loadServiceWorker([]);

    expect(listeners.has('fetch')).toBe(false);
  });

  it('skips waiting on install so it replaces the old worker immediately', async () => {
    const { skipWaiting, dispatchLifecycle } = loadServiceWorker([]);

    await dispatchLifecycle('install');

    expect(skipWaiting).toHaveBeenCalledOnce();
  });

  it('deletes the legacy moneyly caches on activate and claims open clients', async () => {
    const { deleteCache, claim, dispatchLifecycle } = loadServiceWorker([
      'moneyly-v1',
      'moneyly-v2',
    ]);

    await dispatchLifecycle('activate');

    expect(deleteCache).toHaveBeenCalledWith('moneyly-v1');
    expect(deleteCache).toHaveBeenCalledWith('moneyly-v2');
    expect(claim).toHaveBeenCalledOnce();
  });

  it('keeps caches that do not belong to the app', async () => {
    const { deleteCache, dispatchLifecycle } = loadServiceWorker(['moneyly-v1', 'other-lib-cache']);

    await dispatchLifecycle('activate');

    expect(deleteCache).not.toHaveBeenCalledWith('other-lib-cache');
  });
});
