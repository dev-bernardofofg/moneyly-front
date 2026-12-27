import { compileCss } from '@/test/css.util';
import type { ICompiledRule } from '@/types/app.type';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import path from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SwapFade } from './swap-fade';
import { SWAP_FADE_LEAVE_MS } from './swap-fade.constant';

// Uma lib de animação guarda o requestAnimationFrame ao ser importada: a troca precisa vir antes.
const frames = vi.hoisted(() => {
  const request = window.requestAnimationFrame.bind(window);
  const held: FrameRequestCallback[] = [];
  let paused = false;

  window.requestAnimationFrame = (callback) => {
    if (paused) return held.push(callback);
    return request(callback);
  };

  return {
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
      held.splice(0).forEach((callback) => request(callback));
    },
  };
});

// Saída de 120 ms: antes disso cortaria a transição, muito depois pareceria travado.
const EXIT_MS = 120;
const LONGEST_LEAVE_MS = 150;
// Uma troca inteira, com folga: o que está na tela depois disso é definitivo.
const WHOLE_SWAP_MS = 600;
const INTERVALS = Array.from({ length: 41 }, (_, index) => index * 10);
const STARTING_STYLE = /@starting-style/;
const MOTION_ALLOWED = /prefers-reduced-motion: no-preference/;

let rules: ICompiledRule[] = [];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const swap = (key: string, text = key) => (
  <SwapFade swapKey={key}>
    <button>{text}</button>
  </SwapFade>
);

const panelsOf = (container: HTMLElement) => Array.from(container.children) as HTMLElement[];

const isInert = (panel: HTMLElement) => panel.hasAttribute('inert');

const rulesOf = (panel: HTMLElement, property: string) =>
  rules.filter(
    ({ selector, declarations }) =>
      property in declarations && /^\.[^:]+(\\:[^:]+)*$/.test(selector) && panel.matches(selector)
  );

const isStartingRule = ({ atRules }: ICompiledRule) =>
  atRules.some((atRule) => STARTING_STYLE.test(atRule));

// Vale a última regra da cascata, fora o ponto de partida do @starting-style.
const settledValue = (panel: HTMLElement, property: string) => {
  const settled = rulesOf(panel, property).filter((rule) => !isStartingRule(rule));
  if (settled.length === 0) return undefined;
  return settled[settled.length - 1].declarations[property];
};

// O jsdom não aplica o CSS: lê das regras compiladas o valor em que a transição termina.
const finalOpacity = (panel: HTMLElement) => {
  if (panel.style.opacity) return panel.style.opacity;
  const settled = settledValue(panel, 'opacity');
  if (settled === undefined) return '1';
  return settled;
};

const describeScreen = (container: HTMLElement) =>
  panelsOf(container).map(
    (panel) =>
      `${panel.textContent} ${isInert(panel) ? 'inert' : 'active'} opacity ${finalOpacity(panel)}`
  );

beforeAll(async () => {
  rules = await compileCss(path.resolve(import.meta.dirname, '../../app/globals.css'));
}, 30_000);

afterEach(() => {
  vi.useRealTimers();
  frames.resume();
  cleanup();
});

describe('SwapFade sequence', () => {
  // Só o setTimeout anda: a troca não pode esperar quadro nem evento de animação.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  it.each([
    { name: 'two quick changes', keys: ['A', 'B', 'C'] },
    { name: 'three quick changes', keys: ['A', 'B', 'C', 'D'] },
    { name: 'a change and back', keys: ['A', 'B', 'A'] },
    { name: 'three quick changes back to the first key', keys: ['A', 'B', 'C', 'A'] },
  ])('ends on the last key after $name, at any interval', ({ keys }) => {
    const [first, ...changes] = keys;

    const screens = INTERVALS.map((interval) => {
      const { container, rerender } = render(swap(first));
      for (const key of changes) {
        advance(interval);
        rerender(swap(key));
      }
      advance(SWAP_FADE_LEAVE_MS);
      return `${interval} ms: ${describeScreen(container).join(' + ')}`;
    });

    const last = keys[keys.length - 1];
    expect(screens).toEqual(
      INTERVALS.map((interval) => `${interval} ms: ${last} active opacity 1`)
    );
  });

  it('fades the content in from transparent', () => {
    const { container } = render(swap('A'));
    const [panel] = panelsOf(container);
    const starting = rulesOf(panel, 'opacity').filter(isStartingRule);

    expect(settledValue(panel, 'transition-property')).toBe('opacity, translate');
    expect(starting.map(({ declarations }) => declarations.opacity)).toEqual(['0']);
  });

  it('keeps the old content for the whole exit and no longer', () => {
    const { container, rerender } = render(swap('A', 'old'));
    rerender(swap('B', 'new'));
    const [old] = panelsOf(container);
    expect(settledValue(old, 'transition-property')).toBe('opacity, translate');
    expect(parseFloat(String(settledValue(old, 'transition-duration'))) * 1000).toBe(EXIT_MS);

    advance(EXIT_MS);
    expect(container).toHaveTextContent(/^old$/);

    advance(SWAP_FADE_LEAVE_MS - EXIT_MS);
    expect(container).toHaveTextContent(/^new$/);
    expect(SWAP_FADE_LEAVE_MS).toBeLessThanOrEqual(LONGEST_LEAVE_MS);
  });

  it('takes the old content out, inert and unchanged, before the new one comes in', async () => {
    const { container, rerender } = render(swap('A', 'old'));
    const [old] = panelsOf(container);
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(container.textContent));
    observer.observe(container, { childList: true });

    rerender(swap('B', 'new'));
    expect(describeScreen(container)).toEqual(['old inert opacity 0']);
    expect(panelsOf(container)).toEqual([old]);

    rerender(swap('B', 'newer'));
    expect(describeScreen(container)).toEqual(['old inert opacity 0']);

    advance(SWAP_FADE_LEAVE_MS);
    await Promise.resolve();
    observer.disconnect();
    expect(old).not.toBeInTheDocument();
    expect(describeScreen(container)).toEqual(['newer active opacity 1']);
    expect(seen).toEqual(['newer']);
  });

  it('takes out the last live content of the old key, not the one it came in with', () => {
    const { container, rerender } = render(swap('A', 'first'));
    rerender(swap('A', 'old'));

    rerender(swap('B', 'new'));

    expect(describeScreen(container)).toEqual(['old inert opacity 0']);
  });

  it('keeps the first content when its key comes back while it is leaving', () => {
    const { container, rerender } = render(swap('A'));
    const [first] = panelsOf(container);

    rerender(swap('B'));
    advance(EXIT_MS);
    expect(isInert(first)).toBe(true);
    rerender(swap('A', 'A again'));

    expect(describeScreen(container)).toEqual(['A again active opacity 1']);
    advance(WHOLE_SWAP_MS);
    expect(panelsOf(container)).toEqual([first]);
    expect(describeScreen(container)).toEqual(['A again active opacity 1']);
  });

  it('updates the content under the same key without mounting it again', () => {
    const { container, rerender } = render(swap('A', 'one'));
    const button = container.querySelector('button');

    rerender(swap('A', 'two'));
    expect(button).toHaveTextContent('two');
    advance(WHOLE_SWAP_MS);
    rerender(swap('A', 'three'));

    expect(container.querySelector('button')).toBe(button);
    expect(describeScreen(container)).toEqual(['three active opacity 1']);
  });

  it('only fades with reduced motion', () => {
    const { container, rerender } = render(swap('A'));
    const [panel] = panelsOf(container);
    const entering = rulesOf(panel, 'translate');
    rerender(swap('B'));
    const moves = rulesOf(panel, 'translate');

    // Um deslocamento na entrada e outro na saída, os dois só para quem aceita movimento.
    expect(entering).toHaveLength(1);
    expect(moves).toHaveLength(2);
    for (const { atRules } of moves) expect(atRules.join(' ')).toMatch(MOTION_ALLOWED);
    for (const { atRules } of rulesOf(panel, 'opacity')) {
      expect(atRules.join(' ')).not.toMatch(MOTION_ALLOWED);
    }
  });
});

// Tempo real: os dois defeitos que a animação por JavaScript já causou aqui.
describe('SwapFade in real time', () => {
  it('ends on the last key when the change lands together with the end of the exit', async () => {
    const { container, rerender } = render(swap('A'));
    await sleep(300);
    rerender(swap('B'));

    // O act segura os renders: o fim da saída de A e o pedido de C caem no mesmo.
    await act(async () => {
      await sleep(300);
      rerender(swap('C'));
    });
    await waitFor(() => expect(describeScreen(container)).toEqual(['C active opacity 1']));

    rerender(swap('D'));
    await waitFor(() => expect(describeScreen(container)).toEqual(['D active opacity 1']));
  });

  it('stays visible when the first key comes back within the frame that ends its entry', async () => {
    const { container, rerender } = render(swap('A'));
    await sleep(150);
    // A entrada (250 ms) vence sem o último quadro, como numa máquina lenta.
    frames.pause();
    await sleep(200);
    rerender(swap('B'));
    await sleep(0);
    rerender(swap('A'));
    frames.resume();

    await waitFor(() => expect(describeScreen(container)).toEqual(['A active opacity 1']));
    // Visível agora não basta: uma saída esquecida ainda apagaria o painel depois.
    await sleep(WHOLE_SWAP_MS);
    expect(describeScreen(container)).toEqual(['A active opacity 1']);
  });
});
