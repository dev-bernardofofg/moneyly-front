'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import { cn } from '@/lib/utils';
import type { IRecurringSuggestionsProps } from '@/types/routes-recurring-transactions.type';
import { Loader2 } from 'lucide-react';
import { useId } from 'react';
import { RecurringSuggestionRow } from './recurring-suggestion-row';
import { registerLabel, suggestionsTitle } from './recurring-suggestions.helpers';
import {
  AMOUNT_WORDS,
  NEW_RECURRING_WORDS,
  SUGGESTION_WORDS,
} from './recurring-transaction.constant';

export const RecurringSuggestions = ({
  suggestions,
  chosen,
  isSelected,
  toggle,
  setAmount,
  register,
  isRegistering,
  isEmbedded,
}: IRecurringSuggestionsProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      // min-w-0: como item do grid do diálogo, um nome longo alargaria a seção.
      className={cn('min-w-0', !isEmbedded && 'glass rounded-2xl border p-4 md:p-5')}
    >
      <h2 id={titleId} className="text-[15px] font-semibold">
        {suggestionsTitle(suggestions.length)}
      </h2>
      <p className="mb-2 text-xs text-muted-foreground">{SUGGESTION_WORDS.hint}</p>
      <ul className="divide-y divide-border border-t border-border">
        {suggestions.map((item) => (
          <RecurringSuggestionRow
            key={item.id}
            item={item}
            isSelected={isSelected(item.id)}
            disabled={isRegistering}
            onToggle={toggle}
            onAmountChange={setAmount}
          />
        ))}
      </ul>
      <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <BaseDialog
          title={NEW_RECURRING_WORDS.title}
          description={NEW_RECURRING_WORDS.description}
          trigger={
            <Button variant="outline" className="h-11 md:h-9" disabled={isRegistering}>
              {SUGGESTION_WORDS.byHand}
            </Button>
          }
        >
          <UpsertTransactionRecurringForm />
        </BaseDialog>
        {/* aria-disabled, e não disabled: o botão desabilitado perderia o foco. */}
        <Button
          className={cn(
            'h-11 aria-disabled:opacity-50 md:h-9',
            isRegistering ? 'aria-disabled:cursor-wait' : 'aria-disabled:cursor-default'
          )}
          aria-disabled={isRegistering || chosen.length === 0}
          aria-busy={isRegistering}
          onClick={register}
        >
          {isRegistering && (
            <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
          )}
          {registerLabel(chosen.length)}
          {isRegistering && <span className="sr-only">, {AMOUNT_WORDS.saving}</span>}
        </Button>
      </div>
    </section>
  );
};
