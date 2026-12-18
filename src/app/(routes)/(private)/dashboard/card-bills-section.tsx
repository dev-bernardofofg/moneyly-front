import { BlockError } from '@/components/states/block-error';
import { Section } from '@/components/cards/section';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CardBillsSectionProps } from '@/types/routes-dashboard.type';
import { ROUTES } from '@/lib/routes';
import { Skeleton } from '@/components/ui/skeleton';
import { CreditCard } from 'lucide-react';
import Link from 'next/link';
import { BillRow } from './bill-row';
import { CARD_BILLS_NEUTRAL_TITLE } from './card-bills.constant';
import { billKey, billsHeading, splitBillsBySalary } from './card-bills.helpers';
import { SalaryMarker } from './salary-marker';

export const CardBillsSection = ({
  data,
  nextPayment,
  loading,
  error,
  onRetry,
}: CardBillsSectionProps) => {
  if (loading) {
    return (
      <Section Icon={CreditCard} title={CARD_BILLS_NEUTRAL_TITLE}>
        <div className="space-y-3" aria-label="Carregando faturas">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Section>
    );
  }

  if (error || !data) {
    return (
      <Section Icon={CreditCard} title={CARD_BILLS_NEUTRAL_TITLE}>
        <BlockError message="Não foi possível carregar as faturas." onRetry={onRetry} />
      </Section>
    );
  }

  if (data.bills.length === 0) {
    return (
      <Section Icon={CreditCard} title={CARD_BILLS_NEUTRAL_TITLE}>
        <p className="py-4 text-sm text-muted-foreground">
          Nenhum cartão cadastrado.{' '}
          <Link
            href={ROUTES.ACCOUNTS}
            className="font-medium text-primary-strong underline-offset-2 hover:underline"
          >
            Cadastre um cartão
          </Link>{' '}
          para ver as faturas por categoria.
        </p>
      </Section>
    );
  }

  const heading = billsHeading(data.mode);
  // Só o período atual olha para o próximo salário; num período passado a linha não diz nada.
  const salary = data.mode === 'open' && nextPayment ? nextPayment : null;
  const { before, after } = splitBillsBySalary(data.bills, salary ? salary.date : null);

  return (
    <Section
      Icon={CreditCard}
      title={heading.title}
      action={
        <Link
          href={ROUTES.CARD_BILLS}
          className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Ver histórico
        </Link>
      }
    >
      <p className="sr-only">{heading.caption}</p>
      <p className="mb-3 text-2xl font-semibold tabular-nums">
        {FN_UTILS_NUMBERS.formatCurrency(data.total)}
      </p>

      <ul aria-label="Faturas por vencimento">
        {before.map((bill) => (
          <BillRow key={billKey(bill)} bill={bill} />
        ))}
        {salary && <SalaryMarker nextPayment={salary} />}
        {after.map((bill) => (
          <BillRow key={billKey(bill)} bill={bill} />
        ))}
      </ul>
    </Section>
  );
};
