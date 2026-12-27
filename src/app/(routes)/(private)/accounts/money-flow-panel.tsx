import { SwapFade } from '@/components/motions/swap-fade';
import { Button } from '@/components/ui/button';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { FlowLevel, IMoneyFlowPanelProps } from '@/types/routes-accounts.type';
import { X } from 'lucide-react';
import {
  ALL_TRANSFERS_TITLE,
  CLOSE_LABEL,
  FLOW_PANEL_LABEL,
  NET_TRANSFER_NOTE,
} from './accounts.constant';
import { FlowBills } from './flow-bills';
import { FlowCategories } from './flow-categories';
import { FlowEntries } from './flow-entries';
import { FlowSummary } from './flow-summary';
import { FlowTransfers } from './flow-transfers';
import { formatShare } from './money-flow.helpers';
import { grossSent } from './money-flow-panel.helpers';
import { levelToParam } from './money-flow-trail.helpers';

export const MoneyFlowPanel = ({ action, flow, graph, panelRef }: IMoneyFlowPanelProps) => {
  const { level, selection, selectedId, isListingTransfers } = action;

  // A linha tocada sai da tela junto com o conteúdo: sem isso o foco cairia no body e o Esc parava.
  const keepFocus = () => panelRef.current?.focus({ preventScroll: true });
  const select = (id: string) => {
    action.select(id);
    // A dica é da última faixa tocada no gráfico, e a escolha aqui pode ser outra.
    action.setHint(null);
    keepFocus();
  };
  const close = () => {
    action.dismiss();
    keepFocus();
  };
  const listTransfers = () => {
    action.listTransfers();
    keepFocus();
  };
  // Só se o foco estava na linha removida ou já se perdeu: senão a pessoa está em outro lugar.
  const recoverFocus = (transferId: string) => {
    const active = document.activeElement;
    const lost = active === document.body || active?.closest(`[data-transfer-id="${transferId}"]`);
    if (lost) keepFocus();
  };
  const open = (next: FlowLevel) => {
    action.open(next);
    keepFocus();
  };

  let title = '';
  let detail = '';
  if (selection) {
    title = selection.title;
    detail = `${formatShare(selection.share)} ${selection.shareOf}`;
    // Menor que o bruto: descontou a volta direta ou um círculo entre três contas.
    const discounted =
      selection.detail.kind === 'transfers' && selection.amount < grossSent(flow, selection.detail);
    if (level.kind === 'all' && discounted) {
      detail = `${detail}, ${NET_TRANSFER_NOTE}`;
    }
  }
  if (isListingTransfers) title = ALL_TRANSFERS_TITLE;
  let announcement = title;
  if (selection) {
    announcement = `${title}, ${FN_UTILS_NUMBERS.formatCurrency(selection.amount)}, ${detail}`;
  }

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label={FLOW_PANEL_LABEL}
      className="glass min-w-0 rounded-2xl border p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring md:p-5"
    >
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <SwapFade swapKey={`${levelToParam(level)}:${selectedId}:${isListingTransfers}`}>
        {!title && (
          <FlowSummary
            flow={flow}
            graph={graph}
            level={level}
            accounts={action.accounts}
            onSelect={select}
            onListTransfers={listTransfers}
          />
        )}
        {title && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <h2 className="min-w-0 break-words text-[17px] font-semibold leading-tight">
                {title}
              </h2>
              <Button
                variant="secondary"
                size="sm"
                className="h-11 shrink-0 md:h-9"
                onClick={close}
              >
                {CLOSE_LABEL}
                <X aria-hidden />
              </Button>
            </div>
            {selection && (
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {FN_UTILS_NUMBERS.formatCurrency(selection.amount)}
                </p>
                <p className="text-xs text-muted-foreground">{detail}</p>
              </div>
            )}
            {isListingTransfers && (
              <FlowTransfers flow={flow} bothDirections={false} onRemoved={recoverFocus} />
            )}
            {selection?.detail.kind === 'transfers' && (
              <FlowTransfers
                flow={flow}
                path={selection.detail}
                bothDirections={level.kind === 'all'}
                onRemoved={recoverFocus}
              />
            )}
            {selection?.detail.kind === 'categories' && (
              <FlowCategories
                items={selection.detail.items}
                opens={selection.detail.opens}
                onOpen={open}
              />
            )}
            {selection?.detail.kind === 'entries' && (
              <FlowEntries
                flow={flow}
                type={selection.detail.type}
                categoryId={selection.detail.categoryId}
                accountIds={selection.detail.accountIds}
              />
            )}
            {selection?.detail.kind === 'bills' && (
              <FlowBills payments={selection.detail.payments} accounts={action.accounts} />
            )}
          </div>
        )}
      </SwapFade>
    </aside>
  );
};
