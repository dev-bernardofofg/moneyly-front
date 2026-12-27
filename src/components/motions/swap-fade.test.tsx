import { act, cleanup, render, waitFor } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SwapFade } from './swap-fade';

// O motion guarda o requestAnimationFrame ao ser importado: a troca precisa vir antes dele.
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

const INTERVALS = Array.from({ length: 41 }, (_, index) => index * 10);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const swap = (key: string, text = key) => (
  <SwapFade swapKey={key}>
    <button>{text}</button>
  </SwapFade>
);

const panelsOf = (container: HTMLElement) => Array.from(container.children) as HTMLElement[];

const isInert = (panel: HTMLElement) => panel.hasAttribute('inert');

const describeScreen = (container: HTMLElement) =>
  panelsOf(container).map(
    (panel) =>
      `${panel.textContent} ${isInert(panel) ? 'inert' : 'active'} opacity ${panel.style.opacity}`
  );

const playChanges = async (keys: string[], interval: number) => {
  const [first, ...changes] = keys;
  const { container, rerender } = render(swap(first));
  await sleep(300);
  for (const key of changes) {
    rerender(swap(key));
    await sleep(interval);
  }
  await sleep(1000);
  return `${interval} ms: ${describeScreen(container).join(' + ')}`;
};

afterEach(() => {
  frames.resume();
  cleanup();
});

describe('SwapFade', () => {
  it.each([
    { name: 'two quick changes', keys: ['A', 'B', 'C'] },
    { name: 'three quick changes', keys: ['A', 'B', 'C', 'D'] },
    { name: 'three quick changes back to the first key', keys: ['A', 'B', 'C', 'A'] },
  ])(
    'ends on the last key after $name, at any interval',
    async ({ keys }) => {
      const last = keys[keys.length - 1];

      const screens = await Promise.all(INTERVALS.map((interval) => playChanges(keys, interval)));

      expect(screens).toEqual(
        INTERVALS.map((interval) => `${interval} ms: ${last} active opacity 1`)
      );
    },
    20_000
  );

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

  it('ends on the last key when the browser draws no frame, as in a background tab', async () => {
    const { container, rerender } = render(swap('A'));
    await sleep(300);
    frames.pause();

    rerender(swap('B'));
    await sleep(100);
    rerender(swap('C'));
    await waitFor(() => expect(container).toHaveTextContent(/^C$/));
    expect(isInert(panelsOf(container)[0])).toBe(false);

    frames.resume();
    await waitFor(() => expect(describeScreen(container)).toEqual(['C active opacity 1']));
  });

  it('takes the old content out, inert and unchanged, before the new one comes in', async () => {
    const { container, rerender } = render(swap('A', 'old'));
    await sleep(300);
    const [old] = panelsOf(container);
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(container.textContent));
    observer.observe(container, { childList: true });

    rerender(swap('B', 'new'));
    expect(panelsOf(container)).toEqual([old]);
    expect(old).toHaveTextContent('old');
    expect(isInert(old)).toBe(true);

    rerender(swap('B', 'newer'));
    expect(old).toHaveTextContent('old');

    await waitFor(() => expect(old).not.toBeInTheDocument());
    await waitFor(() => expect(describeScreen(container)).toEqual(['newer active opacity 1']));
    observer.disconnect();
    expect(seen).toEqual(['newer']);
  });

  it('keeps the first content when its key comes back while it is leaving', async () => {
    const { container, rerender } = render(swap('A'));
    await sleep(300);
    const [first] = panelsOf(container);

    rerender(swap('B'));
    await sleep(60);
    expect(isInert(first)).toBe(true);
    rerender(swap('A', 'A again'));

    expect(isInert(first)).toBe(false);
    await sleep(400);
    expect(panelsOf(container)).toEqual([first]);
    expect(describeScreen(container)).toEqual(['A again active opacity 1']);
  });

  it('updates the content under the same key without mounting it again', async () => {
    const { container, rerender } = render(swap('A', 'one'));
    const button = container.querySelector('button');

    rerender(swap('A', 'two'));
    expect(button).toHaveTextContent('two');
    await sleep(400);
    rerender(swap('A', 'three'));

    expect(button).toHaveTextContent('three');
    expect(container.querySelector('button')).toBe(button);
    expect(isInert(panelsOf(container)[0])).toBe(false);
  });

  it('only fades with reduced motion', async () => {
    const reduced = (key: string) => (
      <MotionConfig reducedMotion="always">{swap(key)}</MotionConfig>
    );
    const { container, rerender } = render(reduced('A'));
    await sleep(400);
    const opacities = new Set<string>();
    const positions = new Set<string>();

    rerender(reduced('B'));
    for (let frame = 0; frame < 40; frame += 1) {
      const [panel] = panelsOf(container);
      opacities.add(panel.style.opacity);
      positions.add(panel.style.transform);
      await sleep(10);
    }

    await waitFor(() => expect(describeScreen(container)).toEqual(['B active opacity 1']));
    expect(opacities.size).toBeGreaterThan(4);
    // Sem quadro intermediário: a posição troca de uma vez.
    const steps = ['none', 'translateY(8px)', 'translateY(-4px)'];
    expect(Array.from(positions).filter((position) => !steps.includes(position))).toEqual([]);
  });
});
