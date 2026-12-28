'use client';

import { useGetOverviewInsightsPlaces } from '@/api/generated/hooks/overview/overview';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICategoryPlacesProps } from '@/types/routes-insights.type';
import {
  PLACE_COUNT_SUFFIX,
  PLACES_ERROR_MESSAGE,
  PLACES_LOADING_LABEL,
  PLACES_TITLE,
} from './insights.constant';

export const CategoryPlaces = ({ periodId, categoryId, onRetry }: ICategoryPlacesProps) => {
  const query = useGetOverviewInsightsPlaces({ periodId, categoryId });
  const failed = query.isError || (query.fetchStatus === 'paused' && query.isPending);
  const retry = () => {
    // O botão sai da tela ao recarregar: sem isto o foco cairia no body.
    onRetry();
    query.refetch();
  };

  if (!query.data) {
    if (failed) {
      return <BlockError message={PLACES_ERROR_MESSAGE} onRetry={retry} className="py-0" />;
    }
    return <Skeleton className="h-24 w-full" aria-label={PLACES_LOADING_LABEL} />;
  }
  const places = query.data.data;
  // Só parcela prevista: não há lugar para mostrar.
  if (places.length === 0) return null;

  return (
    <div>
      <h3 className="text-muted-foreground text-[13px] font-medium">{PLACES_TITLE}</h3>
      {failed && <BlockError message={PLACES_ERROR_MESSAGE} onRetry={retry} className="py-0" />}
      <ul className="divide-y">
        {places.map((place) => (
          <li key={place.name} className="flex items-center gap-2 py-2 text-sm">
            <span className="min-w-0 truncate">{place.name}</span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {`${place.count}${PLACE_COUNT_SUFFIX}`}
            </span>
            <span className="ml-auto shrink-0 font-semibold tabular-nums">
              {FN_UTILS_NUMBERS.formatCurrency(place.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
