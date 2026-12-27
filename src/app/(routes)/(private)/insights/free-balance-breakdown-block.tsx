import { FreeBalanceBreakdown } from '@/components/cards/free-balance-breakdown';
import { FREE_BALANCE_BREAKDOWN_TITLE } from '@/components/cards/free-balance-breakdown.constant';
import { Section } from '@/components/cards/section';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import type { IFreeBalanceBreakdownBlockProps } from '@/types/routes-insights.type';
import { WalletCards } from 'lucide-react';

export const FreeBalanceBreakdownBlock = ({
  forecast,
  loading,
  error,
  onRetry,
}: IFreeBalanceBreakdownBlockProps) => {
  if (loading) {
    return (
      <section
        className="flex flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6"
        aria-label="Carregando detalhamento do saldo livre"
      >
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-14 w-56" />
        <Skeleton className="h-3.5 w-full" />
      </section>
    );
  }

  if (error || !forecast) {
    return (
      <Section Icon={WalletCards} title={FREE_BALANCE_BREAKDOWN_TITLE}>
        <BlockError message="Não foi possível detalhar o Saldo Livre." onRetry={onRetry} />
      </Section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6">
      <span className="text-[13px] font-medium text-muted-foreground">
        {FREE_BALANCE_BREAKDOWN_TITLE}
      </span>
      <FreeBalanceBreakdown forecast={forecast} />
    </section>
  );
};
