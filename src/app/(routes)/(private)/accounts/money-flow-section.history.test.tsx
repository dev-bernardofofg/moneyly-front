import type { QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useInsertionEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answer, DAILY, MAIN, SAVINGS } from './money-flow-section.fixtures';
import { createClient, realTree, stubChartSize } from './money-flow-section.test-utils';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: 'period-now',
    periods: [{ id: 'period-now', isCurrent: true }],
  }),
}));

let client: QueryClient;

const chart = () => screen.findByRole('group', { name: 'Caminho do dinheiro' });
const address = () => `${window.location.pathname}${window.location.search}`;
const at = (accountId: string) => `/accounts?flow=${accountId}`;
const crumbs = () => {
  const trail = screen.queryByRole('navigation', { name: 'Caminho até aqui' });
  if (!trail) return 'Tudo';
  return [...trail.querySelectorAll('button, [aria-current]')]
    .map((item) => item.textContent)
    .join(' > ');
};

// Toques no mesmo instante, sem esperar nada: mais rápido que qualquer intervalo do nuqs.
const tapNode = (id: string) =>
  fireEvent.click(document.querySelector(`[data-flow-node="${id}"]`)!);
const tapTile = () => fireEvent.click(screen.getByRole('button', { name: 'bloco Diária' }));
const tapUp = () => fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
const tapCrumb = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

const settled = async (expected: string, trail: string) => {
  await waitFor(() => expect(address()).toBe(expected));
  await waitFor(() => expect(crumbs()).toBe(trail));
};
const browse = async (steps: number, expected: string, trail: string) => {
  act(() => window.history.go(steps));
  await settled(expected, trail);
};
// A entrada antes de Contas é outra tela: chegar nela é ter saído.
const leaves = async () => {
  act(() => window.history.back());
  await waitFor(() => expect(address()).toBe('/dashboard'));
};

const show = async () => {
  render(realTree(client));
  await chart();
};
const enter = async (path = '/accounts') => {
  window.history.pushState(null, '', '/dashboard');
  window.history.pushState(null, '', path);
  await show();
};
// O documento novo só reencontra o endereço e o estado da entrada.
const reload = async () => {
  cleanup();
  client.clear();
  await show();
};

beforeEach(() => {
  client = createClient();
  stubChartSize();
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('money flow history with quick taps', () => {
  it('has one entry per opened level, at once', async () => {
    await enter();
    const before = window.history.length;

    tapNode(`account:${MAIN}`);
    expect(address()).toBe(at(MAIN));
    tapTile();

    expect(address()).toBe(at(DAILY));
    expect(window.history.length).toBe(before + 2);
    await settled(at(DAILY), 'Tudo > Principal > Diária');
    await browse(-1, at(MAIN), 'Tudo > Principal');
    await browse(-1, '/accounts', 'Tudo');
    await leaves();
  });

  it('stays on the screen on "Tudo" right after two levels', async () => {
    await enter();

    tapNode(`account:${MAIN}`);
    tapTile();
    tapCrumb('Tudo');

    await settled('/accounts', 'Tudo');
    await leaves();
  });

  it('climbs a single level on "Voltar" right after opening', async () => {
    await enter();

    tapNode(`account:${MAIN}`);
    tapTile();
    tapUp();

    await settled(at(MAIN), 'Tudo > Principal');
    await browse(-1, '/accounts', 'Tudo');
    await leaves();
  });

  it('takes no other tap until the browser has gone back', async () => {
    await enter();
    tapNode(`account:${MAIN}`);
    await settled(at(MAIN), 'Tudo > Principal');

    tapUp();
    tapTile();
    tapUp();
    await settled('/accounts', 'Tudo');

    tapTile();
    await settled(at(DAILY), 'Tudo > Diária');
    await browse(-1, '/accounts', 'Tudo');
    await leaves();
  });
});

describe('money flow history while the screen draws', () => {
  // No navegador o React desenha entre um ouvinte de popstate e o seguinte; no jsdom, só se alguém pedir.
  it('takes the next tap right after the browser goes back', async () => {
    let redraw = () => {};
    const drawInTheMiddle = () => act(() => redraw());
    window.addEventListener('popstate', drawInTheMiddle);
    window.history.pushState(null, '', '/dashboard');
    window.history.pushState(null, '', '/accounts');
    const view = render(realTree(client));
    redraw = () => view.rerender(realTree(client));
    await chart();
    tapNode(`account:${MAIN}`);
    tapTile();
    await settled(at(DAILY), 'Tudo > Principal > Diária');

    tapUp();
    await settled(at(MAIN), 'Tudo > Principal');
    tapUp();

    await settled('/accounts', 'Tudo');
    window.removeEventListener('popstate', drawInTheMiddle);
    await leaves();
  });
});

describe('money flow history kept by each entry', () => {
  const goDeep = async () => {
    await enter();
    tapNode(`account:${MAIN}`);
    tapTile();
    await settled(at(DAILY), 'Tudo > Principal > Diária');
  };

  it('keeps the trail after a reload, and leaves from "Tudo"', async () => {
    await goDeep();
    await reload();
    await settled(at(DAILY), 'Tudo > Principal > Diária');

    tapCrumb('Tudo');

    await settled('/accounts', 'Tudo');
    await leaves();
  });

  it('climbs after a reload with "Voltar"', async () => {
    await goDeep();
    await reload();

    tapUp();
    await settled(at(MAIN), 'Tudo > Principal');
    tapUp();
    await settled('/accounts', 'Tudo');
    await leaves();
  });

  it('knows the whole trail after going back and forward', async () => {
    await goDeep();
    await browse(-2, '/accounts', 'Tudo');
    await browse(2, at(DAILY), 'Tudo > Principal > Diária');

    tapUp();

    await settled(at(MAIN), 'Tudo > Principal');
    await browse(-1, '/accounts', 'Tudo');
    await leaves();
  });

  it('finds the trail again when coming back from another screen, even reloaded there', async () => {
    await goDeep();
    cleanup();
    client.clear();
    window.history.pushState(null, '', '/transactions');
    act(() => window.history.back());
    await waitFor(() => expect(address()).toBe(at(DAILY)));
    await show();
    await settled(at(DAILY), 'Tudo > Principal > Diária');

    tapCrumb('Tudo');

    await settled('/accounts', 'Tudo');
    await leaves();
  });

  // O Next faz isso ao remontar uma tela que não estava no cache dele (server-patch).
  const WipesTheEntry = () => {
    useInsertionEffect(() => {
      window.history.replaceState(null, '', window.location.href);
    }, []);
    return null;
  };

  it('writes the trail back when the router clears the entry on arrival', async () => {
    await goDeep();
    cleanup();
    client.clear();
    render(
      <>
        <WipesTheEntry />
        {realTree(client)}
      </>
    );
    await chart();
    await settled(at(DAILY), 'Tudo > Principal > Diária');
    await reload();

    tapCrumb('Tudo');

    await settled('/accounts', 'Tudo');
    await leaves();
  });
});

describe('money flow history opened by a link', () => {
  it('turns the first level into "Tudo", with nothing deeper behind', async () => {
    await enter(at(SAVINGS));
    await settled(at(SAVINGS), 'Tudo > Reserva');
    tapTile();
    await settled(at(DAILY), 'Tudo > Reserva > Diária');

    tapCrumb('Tudo');

    await settled('/accounts', 'Tudo');
    await leaves();
  });

  it('replaces the only level on "Voltar"', async () => {
    await enter(at(SAVINGS));

    tapUp();

    await settled('/accounts', 'Tudo');
    await leaves();
  });
});
