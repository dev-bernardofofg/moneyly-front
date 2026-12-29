import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeRadioGroup } from './theme-radio-group';

const { setTheme, current } = vi.hoisted(() => ({
  setTheme: vi.fn(),
  current: { theme: 'system' },
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({ theme: current.theme, setTheme }),
}));

const renderGroup = (variant: 'segmented' | 'preview') =>
  render(
    <>
      <span id="aparencia">Aparência</span>
      <ThemeRadioGroup labelledBy="aparencia" variant={variant} />
    </>
  );

afterEach(() => {
  cleanup();
  setTheme.mockReset();
  current.theme = 'system';
});

describe('ThemeRadioGroup', () => {
  it('marks the current theme', () => {
    renderGroup('preview');

    expect(screen.getByRole('radiogroup', { name: 'Aparência' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Automático' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Claro' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Escuro' })).not.toBeChecked();

    cleanup();
    renderGroup('segmented');

    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
  });

  it('changes the theme with arrow keys', async () => {
    current.theme = 'light';
    renderGroup('preview');
    const light = screen.getByRole('radio', { name: 'Claro' });
    act(() => light.focus());

    fireEvent.keyDown(light, { key: 'ArrowRight' });

    await waitFor(() => expect(setTheme).toHaveBeenCalledWith('dark'));
    expect(screen.getByRole('radio', { name: 'Escuro' })).toHaveFocus();
  });

  it('keeps one radio in the tab order', () => {
    current.theme = 'dark';
    renderGroup('preview');

    // O Tab entra pelo grupo, que entrega o foco ao marcado.
    act(() => screen.getByRole('radiogroup').focus());

    const dark = screen.getByRole('radio', { name: 'Escuro' });
    expect(dark).toHaveFocus();
    expect(screen.getAllByRole('radio').filter((radio) => radio.tabIndex === 0)).toEqual([dark]);
  });

  it('marks nothing before mounting', () => {
    const html = renderToString(<ThemeRadioGroup labelledBy="aparencia" variant="preview" />);

    expect(html.match(/role="radio"/g)).toHaveLength(3);
    expect(html).not.toContain('aria-checked="true"');
  });
});
