import type { ICompanySlice } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CompanyBlocks } from './company-blocks';

afterEach(cleanup);

const slice = (companyId: string, name: string, minutes: number): ICompanySlice => ({
  companyId,
  name,
  isRemoved: false,
  minutes,
  amount: minutes * 70,
});
const slices = [slice('farol', 'Estúdio Farol', 2025), slice('cambui', 'Ateliê Cambuí', 945)];

describe('CompanyBlocks', () => {
  it('has no company blocks with one company', () => {
    const { container } = render(
      <CompanyBlocks slices={[slices[0]]} selectedId={null} onToggle={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('presses the selected block and toggles on click', () => {
    const onToggle = vi.fn();
    render(<CompanyBlocks slices={slices} selectedId="cambui" onToggle={onToggle} />);

    const selected = screen.getByRole('button', {
      name: /^Ateliê Cambuí: 15h 45min, R\$\s661,50$/,
    });
    const other = screen.getByRole('button', { name: /^Estúdio Farol: 33h 45min/ });
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    expect(other).toHaveAttribute('aria-pressed', 'false');
    expect(selected).toHaveTextContent('15h45Ateliê Cambuí');
    expect(other).toHaveStyle({ flexGrow: '2025' });

    fireEvent.click(other);
    expect(onToggle).toHaveBeenCalledWith('farol');
  });

  it('labels a removed company', () => {
    const removed = { ...slice('mares', 'Oficina Marés', 60), isRemoved: true };
    render(<CompanyBlocks slices={[slices[0], removed]} selectedId={null} onToggle={vi.fn()} />);

    const block = screen.getByRole('button', { name: /^Oficina Marés \(removida\): 1h,/ });
    // A marca tem linha própria: as reticências cortam só o nome.
    expect(within(block).getByText('(removida)')).not.toHaveClass('truncate');
    expect(within(block).getByText('Oficina Marés')).toHaveClass('truncate');
  });
});
