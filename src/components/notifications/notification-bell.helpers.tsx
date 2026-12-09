import { Notification } from '@/api/generated/types/Notification';
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  Info,
  PartyPopper,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';

export const severityIcon = (severity: Notification['severity']) => {
  switch (severity) {
    case 'danger':
      return <XCircle className="size-4 text-expense-strong" />;
    case 'warning':
      return <AlertTriangle className="size-4 text-muted-foreground" />;
    default:
      return <Info className="size-4 text-info" />;
  }
};

// bill_reminder/goal_milestone/transaction_* chegam sempre com severity "info";
// diferenciamos o visual pelo type. budget_alert mantém a cor/ícone por severidade.
export const notificationIcon = (n: Pick<Notification, 'type' | 'severity'>) => {
  switch (n.type) {
    case 'bill_reminder':
      return <CalendarClock className="size-4 text-muted-foreground" />;
    case 'check_in_reminder':
      return <CalendarCheck className="size-4 text-primary-strong" />;
    case 'goal_milestone':
      return <PartyPopper className="size-4 text-income-strong" />;
    case 'transaction_income':
      return <TrendingUp className="size-4 text-income-strong" />;
    case 'transaction_expense':
      return <TrendingDown className="size-4 text-expense-strong" />;
    default:
      return severityIcon(n.severity);
  }
};
