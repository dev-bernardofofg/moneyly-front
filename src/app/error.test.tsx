import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PrivateError from './(routes)/(private)/error';
import GlobalError from './error';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(cleanup);

const failure = Object.assign(new Error("Cannot read properties of undefined (reading 'x')"), {
  digest: 'abc123',
});

describe.each([
  ['GlobalError', GlobalError],
  ['PrivateError', PrivateError],
])('%s', (_name, Boundary) => {
  it('hides the raw error message and shows the support code', () => {
    render(<Boundary error={failure} reset={vi.fn()} />);

    expect(screen.queryByText(/Cannot read properties/)).not.toBeInTheDocument();
    expect(screen.getByText(/Código de suporte: abc123/)).toBeInTheDocument();
  });

  it('omits the support code when there is no digest', () => {
    render(<Boundary error={new Error('boom')} reset={vi.fn()} />);

    expect(screen.queryByText(/Código de suporte/)).not.toBeInTheDocument();
    expect(screen.queryByText('boom')).not.toBeInTheDocument();
  });
});
