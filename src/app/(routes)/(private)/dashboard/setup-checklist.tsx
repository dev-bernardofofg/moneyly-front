'use client';

import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import type { RecurringTransaction } from '@/api/generated/types/RecurringTransaction';
import { useAccounts } from '@/hooks/use-accounts';
import { SETUP_CHECKLIST_DISMISS_KEY } from '@/lib/session.constant';
import { ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { pendingSetupSteps } from './setup-checklist.helpers';
import { SETUP_CHECKLIST_RECURRING_PARAMS } from './setup-checklist.constant';

const listeners = new Set<() => void>();
let dismissedInMemory = false;

// Conveniência por navegador: some depois de dispensado, mas não precisa sobreviver a tudo.
const readDismissed = () => {
  try {
    return localStorage.getItem(SETUP_CHECKLIST_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

const dismiss = () => {
  try {
    localStorage.setItem(SETUP_CHECKLIST_DISMISS_KEY, '1');
  } catch {
    // Storage bloqueado: some só nesta visita.
  }
  dismissedInMemory = true;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const SetupChecklist = () => {
  const dismissed = useSyncExternalStore(
    subscribe,
    () => dismissedInMemory || readDismissed(),
    () => true
  );
  const { accounts, isLoading: loadingAccounts } = useAccounts();
  const { data: recurringData, isLoading: loadingRecurring } = useGetRecurringTransactions(
    SETUP_CHECKLIST_RECURRING_PARAMS
  );

  if (dismissed || loadingAccounts || loadingRecurring) return null;
  let recurrences: RecurringTransaction[] = [];
  if (recurringData?.data != null) recurrences = recurringData.data;
  const steps = pendingSetupSteps(accounts, recurrences);
  if (steps.length === 0) return null;

  return (
    <section
      aria-labelledby="setup-checklist-title"
      className="rounded-2xl border border-border bg-card px-5 py-4"
    >
      <div className="flex items-center gap-2">
        <h2 id="setup-checklist-title" className="flex-1 text-[15px] font-medium">
          Deixe o Moneyly completo
        </h2>
        <button
          type="button"
          onClick={dismiss}
          className="-mr-1 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Dispensar sugestões de configuração"
        >
          <X className="size-4" />
        </button>
      </div>
      <ul className="mt-1">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <span className="min-w-0 flex-1">{step.text}</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
