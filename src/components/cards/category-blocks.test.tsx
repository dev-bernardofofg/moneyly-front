import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CategoryBlocks } from './category-blocks';

// Dados inventados. O último é pequeno demais para o rótulo e cai na legenda.
const ranking = [
  { key: 'a', name: 'Mercado', amount: 90000 },
  { key: 'b', name: 'Padaria', amount: 9000 },
  { key: 'c', name: 'Feira', amount: 500 },
];

const list = () => screen.getByRole('list', { name: 'Onde foi' });
const legend = (container: HTMLElement) => container.querySelector('ul[aria-hidden]')!;

describe('CategoryBlocks', () => {
  afterEach(cleanup);

  it('keeps the fixed proportion and the brand tones without the new props', () => {
    const { container } = render(<CategoryBlocks ranking={ranking} label="Onde foi" />);

    expect(container.firstElementChild).toBe(list());
    expect(list().getAttribute('style')).toBe('aspect-ratio: 1.4 / 1;');
    expect(list().className).toBe('relative w-full');
    const [first] = screen.getAllByRole('img');
    expect(first!.getAttribute('style')).toBeNull();
    expect(first).toHaveClass('bg-primary-strong', 'text-background');
  });

  it('paints the blocks and the legend with the category colour', () => {
    const { container } = render(
      <CategoryBlocks ranking={ranking} label="Onde foi" color="#2a78d6" />
    );
    const blocks = screen.getAllByRole('img');

    for (const block of blocks) {
      expect(block).toHaveClass('text-foreground');
      expect(block.className).not.toContain('bg-primary-strong');
      expect(block.style.backgroundColor).not.toBe('');
    }
    expect(new Set(blocks.map((block) => block.style.backgroundColor)).size).toBe(blocks.length);
    const swatches = [...legend(container).querySelectorAll<HTMLElement>('li span span:empty')];
    expect(swatches.length).toBeGreaterThan(0);
    // A legenda é o fim do ranking: os pequenos demais para o rótulo.
    expect(swatches.map((swatch) => swatch.style.backgroundColor)).toEqual(
      blocks.slice(-swatches.length).map((block) => block.style.backgroundColor)
    );
  });

  it('fills the height of its parent when fluid, with the legend below the box', () => {
    const { container } = render(<CategoryBlocks ranking={ranking} label="Onde foi" isFluid />);
    const wrapper = container.firstElementChild!;

    expect(wrapper).toHaveClass('flex', 'h-full', 'flex-col');
    expect(list().style.aspectRatio).toBe('');
    expect(list()).toHaveClass('flex-1');
    expect([...wrapper.children]).toEqual([list(), legend(container)]);
  });
});
