import type { ILocationStub } from '@/types/lib.type';
import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pushMocks = vi.hoisted(() => ({
  getMessagingClient: vi.fn(),
  unregister: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
  PUSH_FID_STORAGE_KEY: 'push_fid',
  getMessagingClient: pushMocks.getMessagingClient,
}));
vi.mock('firebase/messaging', () => ({ unregister: pushMocks.unregister }));

const REFRESH_URL = '/auth/refresh';

let routes: Record<
  string,
  (
    config: InternalAxiosRequestConfig
  ) => Pick<AxiosResponse, 'status'> & Partial<Pick<AxiosResponse, 'data'>>
>;
let calls: InternalAxiosRequestConfig[];
let locationStub: ILocationStub;

const adapter: AxiosAdapter = async (config) => {
  calls.push(config);
  const route = routes[config.url as string];
  let reply = { status: 404, data: undefined };
  if (route) reply = { data: undefined, ...route(config) };
  const response = {
    data: reply.data,
    status: reply.status,
    statusText: '',
    headers: {},
    config,
  };
  if (reply.status >= 400) {
    throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
  }
  return response;
};

const loadModule = async () => {
  vi.resetModules();
  return import('./axios-instance');
};

const callsTo = (url: string) => calls.filter((call) => call.url === url);

beforeEach(() => {
  calls = [];
  routes = {};
  locationStub = { href: '' };
  axios.defaults.adapter = adapter;
  vi.stubGlobal('location', locationStub);
  document.cookie = 'auth_token=old-access';
  document.cookie = 'refresh_token=refresh-1';
  localStorage.setItem('auth_user', '{"id":"user-1"}');
  localStorage.setItem('push_fid', 'device-1');
  pushMocks.getMessagingClient.mockResolvedValue({ app: 'messaging' });
  pushMocks.unregister.mockResolvedValue(undefined);
});

afterEach(() => {
  document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = 'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('api request', () => {
  it('sends the stored access token as a bearer header', async () => {
    routes['/me'] = () => ({ status: 200, data: { name: 'Ana' } });
    const { customInstance } = await loadModule();

    const result = await customInstance({ url: '/me' });

    expect(result).toEqual({ name: 'Ana' });
    expect(callsTo('/me')[0].headers.Authorization).toBe('Bearer old-access');
  });

  it('sends no authorization header when signed out', async () => {
    document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    routes['/public'] = () => ({ status: 200, data: {} });
    const { customInstance } = await loadModule();

    await customInstance({ url: '/public' });

    expect(callsTo('/public')[0].headers.Authorization).toBeUndefined();
  });
});

describe('api errors other than 401', () => {
  it('rejects with the status and the readable message from the API', async () => {
    routes['/boom'] = () => ({ status: 422, data: { message: 'Valor inválido' } });
    const { customInstance } = await loadModule();

    await expect(customInstance({ url: '/boom' })).rejects.toEqual({
      status: 422,
      message: 'Valor inválido',
      data: { message: 'Valor inválido' },
    });
    expect(callsTo(REFRESH_URL)).toHaveLength(0);
  });
});

describe('expired access token', () => {
  it('refreshes the token and repeats the request with the new one', async () => {
    routes['/me'] = (config) =>
      config.headers.Authorization === 'Bearer new-access'
        ? { status: 200, data: { name: 'Ana' } }
        : { status: 401 };
    routes[REFRESH_URL] = () => ({ status: 200, data: { data: { accessToken: 'new-access' } } });
    const { customInstance } = await loadModule();

    const result = await customInstance({ url: '/me' });

    expect(result).toEqual({ name: 'Ana' });
    expect(JSON.parse(callsTo(REFRESH_URL)[0].data)).toEqual({ refreshToken: 'refresh-1' });
    expect(document.cookie).toContain('auth_token=new-access');
    expect(locationStub.href).toBe('');
  });

  it('refreshes only once when several requests expire together', async () => {
    routes['/a'] = (config) =>
      config.headers.Authorization === 'Bearer new-access'
        ? { status: 200, data: 'a' }
        : { status: 401 };
    routes['/b'] = (config) =>
      config.headers.Authorization === 'Bearer new-access'
        ? { status: 200, data: 'b' }
        : { status: 401 };
    routes[REFRESH_URL] = () => ({ status: 200, data: { data: { accessToken: 'new-access' } } });
    const { customInstance } = await loadModule();

    const results = await Promise.all([
      customInstance({ url: '/a' }),
      customInstance({ url: '/b' }),
    ]);

    expect(results).toEqual(['a', 'b']);
    expect(callsTo(REFRESH_URL)).toHaveLength(1);
  });

  it('does not loop when the repeated request is still unauthorized', async () => {
    routes['/me'] = () => ({ status: 401, data: { message: 'Sem permissão' } });
    routes[REFRESH_URL] = () => ({ status: 200, data: { data: { accessToken: 'new-access' } } });
    const { customInstance } = await loadModule();

    await expect(customInstance({ url: '/me' })).rejects.toMatchObject({
      status: 401,
      message: 'Sem permissão',
    });
    expect(callsTo('/me')).toHaveLength(2);
    expect(callsTo(REFRESH_URL)).toHaveLength(1);
  });
});

describe('session that cannot be renewed', () => {
  const expectSignedOut = () => {
    expect(document.cookie).not.toContain('auth_token=old-access');
    expect(document.cookie).not.toContain('refresh_token=refresh-1');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(localStorage.getItem('push_fid')).toBeNull();
    expect(pushMocks.unregister).toHaveBeenCalledTimes(1);
    expect(locationStub.href).toBe('/auth');
  };

  it('signs the user out when there is no refresh token', async () => {
    document.cookie = 'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    routes['/me'] = () => ({ status: 401 });
    const { customInstance } = await loadModule();

    await expect(customInstance({ url: '/me' })).rejects.toMatchObject({
      status: 401,
      message: 'Sessão expirada. Faça login novamente.',
    });
    expectSignedOut();
    expect(callsTo(REFRESH_URL)).toHaveLength(0);
  });

  it('signs the user out when the refresh token is rejected', async () => {
    routes['/me'] = () => ({ status: 401 });
    routes[REFRESH_URL] = () => ({ status: 401, data: { message: 'Refresh expirado' } });
    const { customInstance } = await loadModule();

    await expect(customInstance({ url: '/me' })).rejects.toMatchObject({
      status: 401,
      message: 'Refresh expirado',
    });
    expectSignedOut();
  });

  it('signs the user out when the refresh answer carries no access token', async () => {
    routes['/me'] = () => ({ status: 401 });
    routes[REFRESH_URL] = () => ({ status: 200, data: { data: {} } });
    const { customInstance } = await loadModule();

    await expect(customInstance({ url: '/me' })).rejects.toMatchObject({ status: 401 });
    expectSignedOut();
  });

  it('fails every request that was waiting for the refresh', async () => {
    routes['/a'] = () => ({ status: 401 });
    routes['/b'] = () => ({ status: 401 });
    routes[REFRESH_URL] = () => ({ status: 401, data: { message: 'Refresh expirado' } });
    const { customInstance } = await loadModule();

    const results = await Promise.allSettled([
      customInstance({ url: '/a' }),
      customInstance({ url: '/b' }),
    ]);

    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(callsTo(REFRESH_URL)).toHaveLength(1);
    expectSignedOut();
  });

  it('signs the user out when a request to the refresh route itself is unauthorized', async () => {
    routes[REFRESH_URL] = () => ({ status: 401 });
    const { api } = await loadModule();

    await expect(api.post(REFRESH_URL)).rejects.toMatchObject({
      status: 401,
      message: 'Sessão expirada. Faça login novamente.',
    });
    expectSignedOut();
  });

  it.each(['/auth/sign-in', '/auth/google'])(
    'returns the API message when %s is refused, without refreshing or signing out',
    async (url) => {
      routes[url] = () => ({ status: 401, data: { error: 'Credenciais inválidas' } });
      const { api } = await loadModule();

      await expect(api.post(url)).rejects.toMatchObject({
        status: 401,
        message: 'Credenciais inválidas',
      });
      expect(callsTo(REFRESH_URL)).toHaveLength(0);
      expect(localStorage.getItem('auth_user')).not.toBeNull();
      expect(locationStub.href).toBe('');
    }
  );
});
