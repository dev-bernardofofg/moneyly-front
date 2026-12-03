import { Notification } from '@/api/generated/types/Notification';
import {
  AlertTriangle,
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
      return <XCircle className="size-4 text-expense" />;
    case 'warning':
      return <AlertTriangle className="size-4 text-warn" />;
    default:
      return <Info className="size-4 text-info" />;
  }
};

export const severityColor = (severity: Notification['severity']) => {
  switch (severity) {
    case 'danger':
      return 'border-l-expense bg-expense/5';
    case 'warning':
      return 'border-l-warn bg-warn/5';
    default:
      return 'border-l-info bg-info/5';
  }
};

// bill_reminder/goal_milestone/transaction_* chegam sempre com severity "info";
// diferenciamos o visual pelo type. budget_alert mantém a cor/ícone por severidade.
export const notificationIcon = (n: Pick<Notification, 'type' | 'severity'>) => {
  switch (n.type) {
    case 'bill_reminder':
      return <CalendarClock className="size-4 text-warn" />;
    case 'goal_milestone':
      return <PartyPopper className="size-4 text-income" />;
    case 'transaction_income':
      return <TrendingUp className="size-4 text-income" />;
    case 'transaction_expense':
      return <TrendingDown className="size-4 text-expense" />;
    default:
      return severityIcon(n.severity);
  }
};

export const notificationColor = (n: Pick<Notification, 'type' | 'severity'>) => {
  switch (n.type) {
    case 'bill_reminder':
      return 'border-l-warn bg-warn/5';
    case 'goal_milestone':
    case 'transaction_income':
      return 'border-l-income bg-income/5';
    case 'transaction_expense':
      return 'border-l-expense bg-expense/5';
    default:
      return severityColor(n.severity);
  }
};
