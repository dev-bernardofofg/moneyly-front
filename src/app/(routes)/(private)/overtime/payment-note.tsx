import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IPaymentNoteCardProps } from '@/types/routes-overtime.type';
import { formatMonth } from './overtime.helpers';
import { MONTH_NAME_PATTERN, SHORT_DATE_PATTERN } from './overtime.constant';

export const PaymentNoteCard = ({
  note,
  monthYear,
  amount,
  companyName,
  isLoading,
}: IPaymentNoteCardProps) => {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Carregando pagamento"
        className="mt-auto flex flex-col gap-2 rounded-xl border border-border px-3 py-2"
      >
        <Skeleton className="h-4 w-full motion-reduce:animate-none" />
        <Skeleton className="h-2.5 w-full motion-reduce:animate-none" />
        <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />
      </div>
    );
  }

  const money = FN_UTILS_NUMBERS.formatCurrency;
  const workedMonth = formatMonth(monthYear, MONTH_NAME_PATTERN);
  let title: string;
  let value: string | null = null;
  let detail = 'Nada a somar ainda';

  if (note.kind === 'next') {
    const date = FN_UTILS_DATE.formatDay(note.date, SHORT_DATE_PATTERN);
    title = `Cai em ${date}, em ${note.daysLeft} dias`;
    if (note.daysLeft === 0) title = `Cai hoje, ${date}`;
    if (note.daysLeft === 1) title = `Cai amanhã, ${date}`;
    value = money(note.total);
    detail = `Horas de ${workedMonth}`;
    // O pagamento é um só: com filtro a soma continua sendo a de todas as empresas.
    if (companyName) detail = `${detail}, todas as empresas`;
    detail = `${detail} ${money(note.overtime)}`;
  } else {
    let verb = 'Entra';
    if (note.hasEntered) verb = 'Entrou';
    const salaryMonth = { month: note.salaryMonth, year: monthYear.year };
    title = `${verb} no salário de ${formatMonth(salaryMonth, MONTH_NAME_PATTERN)}`;
    if (amount > 0) {
      value = money(amount);
      detail = `Horas de ${workedMonth}`;
      if (companyName) detail = `${detail} de ${companyName}`;
    }
  }

  return (
    <div
      data-testid="payment-note"
      className="mt-auto rounded-xl border border-border bg-highlight px-3 py-2 text-xs tabular-nums"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-[13px] font-semibold">{title}</p>
        {value && <p className="text-sm font-semibold">{value}</p>}
      </div>
      {note.kind === 'next' ? (
        <>
          <div
            aria-hidden="true"
            className="my-1.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full"
          >
            <span className="bg-muted-foreground/45" style={{ flex: `${note.salary} 1 0` }} />
            {note.overtime > 0 && (
              <span
                className="min-w-[3px] bg-primary-strong"
                style={{ flex: `${note.overtime} 1 0` }}
              />
            )}
          </div>
          <ul className="flex flex-wrap gap-x-2.5 text-muted-foreground">
            <li className="flex items-center gap-1">
              <span aria-hidden="true" className="size-[7px] rounded-xs bg-muted-foreground/45" />
              <span>{`Salário ${money(note.salary)}`}</span>
            </li>
            <li className="flex items-center gap-1">
              <span aria-hidden="true" className="size-[7px] rounded-xs bg-primary-strong" />
              <span>{detail}</span>
            </li>
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground">{detail}</p>
      )}
    </div>
  );
};
