import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { THEME_PREVIEW_BLOCK_CLASS } from '@/constants/theme.constant';
import { ThemePreview } from './theme-preview';

describe('ThemePreview', () => {
  it('draws the chart and list blocks with the tokens of the preview theme', () => {
    const { container } = render(<ThemePreview theme="dark" />);

    // bg-card seria resolvido no :root e a miniatura seguiria o tema da página.
    const blocks = container.querySelectorAll('[class*="bg-[hsl(var(--card))]"]');

    expect(blocks).toHaveLength(2);
    blocks.forEach((block) => expect(block).toHaveClass(...THEME_PREVIEW_BLOCK_CLASS.split(' ')));
  });
});
