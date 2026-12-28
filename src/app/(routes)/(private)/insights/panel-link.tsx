import type { IPanelLinkProps } from '@/types/routes-insights.type';
import Link from 'next/link';

export const PanelLink = ({ href, onClick, children }: IPanelLinkProps) => (
  <Link
    href={href}
    onClick={onClick}
    className="text-primary-strong inline-flex min-h-11 items-center self-start text-sm font-medium underline-offset-2 hover:underline md:min-h-8"
  >
    {children}
  </Link>
);
