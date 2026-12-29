import type { ICategoryViewProps } from '@/types/routes-categories.type';
import { CategoryPanel } from './category-panel';
import { CategoryPanelSkeleton } from './category-panel-skeleton';
import { isTileLoading } from './category.helpers';
import { UndetailedPanel } from './undetailed-panel';

export const CategoryDetail = ({ view }: ICategoryViewProps) => {
  const { selected, undetailed, period } = view;

  if (view.isAwaitingTarget) return <CategoryPanelSkeleton />;

  if (!selected) {
    if (!undetailed || !period) return null;
    return (
      <UndetailedPanel
        amount={undetailed.amount}
        period={period}
        isStale={view.isStale}
        onKeep={view.keep}
      />
    );
  }

  return (
    <CategoryPanel
      tile={selected}
      periodId={view.periodId}
      accounts={view.accounts}
      unposted={view.unposted}
      selectableIds={view.selectableIds}
      isLoading={isTileLoading(selected, view)}
      valuesError={view.valuesError}
      incomeError={view.incomeError}
      onSelectPeriod={view.selectPeriod}
      onRemove={view.remove}
      onRetry={view.retry}
      onKeep={view.keep}
      isStale={view.isStale}
    />
  );
};
