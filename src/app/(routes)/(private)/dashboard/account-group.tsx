import type { AccountGroupProps } from '@/types/routes-dashboard.type';

export const AccountGroup = ({ label, children }: AccountGroupProps) => (
  <div>
    <p className="text-sm text-muted-foreground">{label}</p>
    <ul aria-label={label}>{children}</ul>
  </div>
);
