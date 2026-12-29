'use client';

import { Input } from '@/components/ui/input';
import { maskMoney } from '@/components/forms/base-input.helpers';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { FN_UTILS_STRING } from '@/lib/string';
import { cn } from '@/lib/utils';
import { MONEY_INPUT_MAX_LENGTH } from '@/schemas/form-limits.constant';
import type { IRecurringAmountFieldProps } from '@/types/routes-recurring-transactions.type';
import { Loader2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AMOUNT_WORDS } from './recurring-transaction.constant';

export const RecurringAmountField = ({
  title,
  amount,
  type,
  disabled,
  isSaving,
  onSave,
}: IRecurringAmountFieldProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const openedWith = useRef<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const valueId = useId();

  const isIncome = type === 'income';
  let direction: string = AMOUNT_WORDS.expense;
  let sign = '−';
  if (isIncome) {
    direction = AMOUNT_WORDS.income;
    sign = '+';
  }

  const value = (
    <span
      className={cn(
        'whitespace-nowrap text-[15px] font-semibold tabular-nums',
        isIncome ? 'text-income-strong' : 'text-expense-strong'
      )}
    >
      <span className="sr-only">{direction} </span>
      {sign} {FN_UTILS_NUMBERS.formatCurrency(amount)}
    </span>
  );

  if (disabled) return value;

  const open = () => {
    if (isSaving) return;
    openedWith.current = amount;
    setDraft(FN_UTILS_STRING.formatCentsToMoneyInput(amount));
  };

  // Só a primeira saída conta: tirar o input da tela depois do Enter ainda dispara blur.
  const close = (shouldSave: boolean) => {
    const opened = openedWith.current;
    if (opened === null || draft === null) return;
    openedWith.current = null;
    const cents = FN_UTILS_STRING.formatMoneyInputToCents(draft);
    if (shouldSave && cents > 0 && cents !== opened) onSave(cents);
    setDraft(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    // Sem isto o Enter "clica" o botão que recebe o foco e reabre o campo.
    event.preventDefault();
    flushSync(() => close(event.key === 'Enter'));
    buttonRef.current?.focus();
  };

  if (draft !== null) {
    return (
      <Input
        autoFocus
        aria-label={`${AMOUNT_WORDS.field} ${title}`}
        inputMode="numeric"
        maxLength={MONEY_INPUT_MAX_LENGTH}
        value={draft}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setDraft(maskMoney(event.target.value))}
        onKeyDown={handleKeyDown}
        onBlur={() => close(true)}
        className="h-8 w-28 text-right tabular-nums"
      />
    );
  }

  return (
    // aria-disabled, e não disabled: o botão desabilitado perde o foco que acabou de voltar.
    <button
      ref={buttonRef}
      type="button"
      aria-label={`${AMOUNT_WORDS.edit} ${title}`}
      aria-describedby={valueId}
      aria-disabled={isSaving}
      aria-busy={isSaving}
      onClick={open}
      className={cn(
        'group inline-flex min-h-8 items-center gap-1 rounded-sm',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
        isSaving ? 'cursor-wait' : 'cursor-text'
      )}
    >
      {isSaving && (
        <Loader2 aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
      )}
      {/* O tracejado fica no texto: na borda do botão, alto para o toque, ele se soltava do número. */}
      <span
        id={valueId}
        className="underline decoration-muted-foreground/60 decoration-dashed underline-offset-4 group-hover:decoration-primary-strong"
      >
        {value}
        {isSaving && <span className="sr-only">, {AMOUNT_WORDS.saving}</span>}
      </span>
    </button>
  );
};
