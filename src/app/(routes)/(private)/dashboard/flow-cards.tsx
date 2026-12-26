import { DeltaPill } from '@/components/cards/delta-pill';
import { Skeleton } from '@/components/ui/skeleton';
import type { IFlowCardsProps } from '@/types/routes-dashboard.type';
import { buildFlowCards } from './flow-cards.helpers';

export const FlowCards = ({ stats, samePoint, loading }: IFlowCardsProps) => (
  <section
    aria-label="Entradas e saídas"
    className="grid size-full grid-cols-2 gap-3 lg:grid-cols-1"
  >
    {buildFlowCards(stats, samePoint).map((card) => (
      <div
        key={card.flow}
        className="flex min-w-0 flex-col justify-center rounded-2xl border glass p-4 sm:p-5 lg:p-6"
      >
        <p className="text-sm text-muted-foreground">{card.label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-7 w-28 max-w-full" />
        ) : (
          <>
            <p className="mt-1 truncate text-lg font-semibold tabular-nums sm:text-2xl">
              {card.amount}
            </p>
            {card.pill && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <DeltaPill pill={card.pill} />
                <span className="text-xs text-muted-foreground">até {card.through}</span>
              </div>
            )}
          </>
        )}
      </div>
    ))}
  </section>
);
