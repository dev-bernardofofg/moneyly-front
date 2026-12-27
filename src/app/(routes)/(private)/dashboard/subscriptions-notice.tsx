import { ROUTES } from '@/lib/routes';
import type { ISubscriptionsNoticeProps } from '@/types/routes-dashboard.type';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

export const SubscriptionsNotice = ({ subscriptions }: ISubscriptionsNoticeProps) => {
  if (!subscriptions || subscriptions.count === 0) return null;

  return (
    <Link
      href={ROUTES.INSIGHTS}
      className="flex items-center gap-3 rounded-lg px-5 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <span className="min-w-0 flex-1">
        {subscriptions.count}{' '}
        {subscriptions.count === 1 ? 'possível assinatura' : 'possíveis assinaturas'}
        {subscriptions.topTitle && `, maior: ${subscriptions.topTitle}`}
      </span>
      <ChevronRight className="size-4 shrink-0" aria-hidden />
    </Link>
  );
};
