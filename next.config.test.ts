import { describe, expect, it } from 'vitest';
import nextConfig from './next.config';

const scriptSources = async () => {
  const rules = await nextConfig.headers?.();
  const policy = rules?.[0].headers.find(({ key }) => key === 'Content-Security-Policy');
  const directive = policy?.value.split('; ').find((item) => item.startsWith('script-src '));
  return directive?.split(' ');
};

describe('content security policy outside development', () => {
  it('lets the PDF report run its WebAssembly layout engine', async () => {
    expect(await scriptSources()).toContain("'wasm-unsafe-eval'");
  });

  it('keeps JavaScript eval blocked', async () => {
    const sources = await scriptSources();

    expect(sources).toContain("'self'");
    expect(sources).not.toContain("'unsafe-eval'");
  });
});
