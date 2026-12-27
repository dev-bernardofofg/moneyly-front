import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { enableHistorySync, NuqsAdapter } from 'nuqs/adapters/react';
import { vi } from 'vitest';
import { Block } from './money-flow-section.fixtures';

// Como no adaptador do Next, o pushState feito fora do nuqs chega ao useQueryState.
enableHistorySync();

export const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

// Histórico de verdade (jsdom), para o voltar do navegador funcionar como na tela.
export const renderBlock = (client: QueryClient, param?: string) => {
  let path = '/accounts';
  if (param) path = `/accounts?flow=${param}`;
  window.history.replaceState(null, '', path);
  return render(realTree(client));
};

export const realTree = (client: QueryClient) => (
  <NuqsAdapter>
    <QueryClientProvider client={client}>
      <Block />
    </QueryClientProvider>
  </NuqsAdapter>
);

// O formatador separa "R$" do número com espaço que não quebra.
export const money = (text: string) => text.replaceAll('R$ ', 'R$\u00a0');
export const named = (text: string) => ({ name: money(text) });
export const panel = () => screen.getByRole('complementary', { name: 'Detalhes do caminho' });
export const inPanel = () => within(panel());
export const findButton = (text: string) => screen.findByRole('button', named(text));
export const click = async (text: string) => fireEvent.click(await findButton(text));
export const escape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

export const stubChartSize = () =>
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        const entry = { contentRect: { width: 900, height: 340 } } as ResizeObserverEntry;
        this.callback([entry], {} as ResizeObserver);
      }
      unobserve() {}
      disconnect() {}
    }
  );
