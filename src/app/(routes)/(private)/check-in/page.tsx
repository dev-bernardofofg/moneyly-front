'use client';

import { Section } from '@/components/cards/section';
import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { CircleCheck, Landmark, Upload } from 'lucide-react';
import Link from 'next/link';
import { type ChangeEvent, type DragEvent, useState } from 'react';
import { describeAccount, describeLastImport } from '@/components/cards/account-freshness.helpers';
import type {
  AccountsFreshnessProps,
  CheckInFile,
  ContinueCardProps,
  FileDropZoneProps,
  FinalSummaryProps,
  FreeBalanceChange,
} from '@/types/routes-check-in.type';
import { useCheckInAction } from './check-in.action';
import {
  describeImportResult,
  describeOpenBillCheck,
  describeSavingsCheck,
  summarizeFiles,
  summarizeImport,
} from './check-in.helpers';
import { ExceptionsCard } from './check-in-exceptions';
import { SentFilesCard } from './check-in-review';
import { CheckInStepper } from './check-in-stepper';
import { CheckInSummary } from './check-in-summary';

const money = FN_UTILS_NUMBERS.formatCurrency;

const describeBalance = ({ before, after }: FreeBalanceChange) => {
  if (after === null) return 'Importação concluída, mas não foi possível atualizar o Saldo Livre.';
  return before === null
    ? `Saldo Livre depois ${money(after)}.`
    : `Saldo Livre antes ${money(before)}, depois ${money(after)}.`;
};

const describeProgress = (
  files: CheckInFile[],
  importing: boolean,
  finished: boolean,
  balance: FreeBalanceChange | null
) => {
  if (finished && balance) return `Check-in concluído. ${describeBalance(balance)}`;
  if (importing) return 'Importando arquivos...';
  if (files.some((file) => file.status === 'previewing')) return 'Lendo arquivos...';
  if (files.length === 0) return '';

  const { ready, review, failed } = summarizeFiles(files);
  return `Prontos: ${ready} · Para revisar: ${review} · Com erro: ${failed}`;
};

const NoActiveAccount = () => (
  <Section Icon={Landmark} title="Nenhuma conta ativa">
    <div className="space-y-3 py-2 text-sm text-muted-foreground">
      <p>Cadastre uma conta ou cartão para receber os extratos.</p>
      <Link href={ROUTES.ACCOUNTS} className={buttonVariants({ variant: 'default' })}>
        Cadastrar conta
      </Link>
    </div>
  </Section>
);

// Identidade estável: o React só chama este ref ao montar a tela final.
const focusTitle = (title: HTMLHeadingElement | null) => title?.focus();

const FinalSummary = ({
  balance,
  files,
  savingsChecks,
  openBillChecks,
  onRestart,
}: FinalSummaryProps) => (
  <Section Icon={CircleCheck} title="Check-in concluído" titleRef={focusTitle}>
    <div className="space-y-4 py-2">
      <dl className="space-y-1 rounded-2xl bg-highlight p-4">
        {balance.before !== null && (
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">Saldo Livre antes</dt>
            <dd className="font-medium tabular-nums">{money(balance.before)}</dd>
          </div>
        )}
        {balance.after !== null && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-sm text-muted-foreground">Saldo Livre depois</dt>
            <dd className="text-2xl font-bold tabular-nums">{money(balance.after)}</dd>
          </div>
        )}
      </dl>
      {balance.after === null && (
        <p role="alert" className="text-sm text-expense-strong">
          Importação concluída, mas não foi possível atualizar o Saldo Livre.
        </p>
      )}

      <ul className="space-y-1 text-sm">
        {files.map((file) => (
          <li key={file.id}>
            <span className="font-medium">{file.source.name}: </span>
            <span className="text-muted-foreground">
              {file.result ? describeImportResult(file.result) : file.error}
            </span>
          </li>
        ))}
      </ul>

      {savingsChecks.length > 0 && (
        <ul className="space-y-1 text-sm" aria-label="Caixinhas conferidas">
          {savingsChecks.map((check) => (
            <li
              key={check.accountId}
              role={check.error ? 'alert' : undefined}
              className={cn(check.error ? 'text-expense-strong' : 'text-muted-foreground')}
            >
              {describeSavingsCheck(check)}
            </li>
          ))}
        </ul>
      )}

      {openBillChecks.length > 0 && (
        <ul className="space-y-1 text-sm" aria-label="Faturas abertas informadas">
          {openBillChecks.map((check) => (
            <li
              key={check.accountId}
              role={check.error ? 'alert' : undefined}
              className={cn(check.error ? 'text-expense-strong' : 'text-muted-foreground')}
            >
              {describeOpenBillCheck(check)}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={ROUTES.DASHBOARD} className={buttonVariants({ variant: 'default' })}>
          Ir para o início
        </Link>
        <BaseButton type="button" variant="outline" onClick={onRestart}>
          Novo check-in
        </BaseButton>
      </div>
    </div>
  </Section>
);

const FileDropZone = ({ busy, onFiles }: FileDropZoneProps) => {
  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    // Limpar o value esvazia o FileList; copiar antes permite reenviar o mesmo arquivo.
    let selected: File[] = [];
    if (event.target.files != null) selected = Array.from(event.target.files);
    event.target.value = '';
    if (!busy) onFiles(selected);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!busy) onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
      className={cn(
        'rounded-2xl border-2 border-dashed border-primary-strong bg-highlight transition-colors hover:border-primary-strong focus-within:border-primary-strong focus-within:ring-2 focus-within:ring-ring',
        busy && 'opacity-60'
      )}
    >
      <label
        htmlFor="check-in-files"
        className="flex cursor-pointer flex-col items-center gap-2 p-9 text-center"
      >
        <Upload className="size-8 text-primary-strong" aria-hidden />
        <span className="text-xl font-semibold">
          Solte os extratos aqui ou clique para escolher
        </span>
        <span className="text-sm text-muted-foreground">
          Arquivos .ofx ou .pdf. Pode enviar vários de uma vez.
        </span>
        <span aria-hidden className={cn(buttonVariants({ variant: 'default' }), 'mt-2')}>
          Escolher arquivos
        </span>
      </label>
      <input
        id="check-in-files"
        type="file"
        multiple
        accept=".ofx,.pdf,application/x-ofx,application/pdf"
        // disabled tiraria o foco do campo: ocupado, ele só deixa de abrir o seletor.
        aria-disabled={busy}
        onClick={(event) => {
          if (busy) event.preventDefault();
        }}
        onChange={handleInput}
        className="sr-only"
      />
    </div>
  );
};

const AccountsFreshness = ({ accounts }: AccountsFreshnessProps) => {
  const [today] = useState(() => new Date());

  return (
    <Section Icon={Landmark} title="Contas">
      <div className="space-y-3 py-2 text-sm">
        <ul className="space-y-1">
          {accounts.map((account) => (
            <li key={account.id}>
              {[describeAccount(account, today), describeLastImport(account)]
                .filter(Boolean)
                .join(' · ')}
            </li>
          ))}
        </ul>
        <Link
          href={ROUTES.ACCOUNTS}
          className="font-medium text-primary-strong underline-offset-2 hover:underline"
        >
          Corrigir saldo
        </Link>
      </div>
    </Section>
  );
};

const ContinueCard = ({ read, canContinue, onContinue }: ContinueCardProps) => (
  <section className="rounded-2xl border border-border bg-highlight p-6">
    <p className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
      Check-in
    </p>
    <p className="mt-2 text-[15px]">
      {read} {read === 1 ? 'lançamento lido' : 'lançamentos lidos'}. Nada é salvo até você
      confirmar.
    </p>
    <div className="mt-4 max-md:fixed max-md:inset-x-0 max-md:bottom-[68px] max-md:z-10 max-md:mt-0 max-md:border-t max-md:border-border max-md:bg-card/90 max-md:p-3 max-md:backdrop-blur">
      <BaseButton
        type="button"
        className="h-11 w-full"
        disabled={!canContinue}
        onClick={onContinue}
      >
        Continuar
      </BaseButton>
    </div>
  </section>
);

const CheckInPage = () => {
  const {
    files,
    stage,
    canContinue,
    before,
    openSummary,
    closeSummary,
    busy,
    importing,
    finished,
    balance,
    activeAccounts,
    savings,
    savingsChecks,
    openBills,
    openBillChecks,
    accountsLoading,
    accountsError,
    accountOptionsFor,
    nameById,
    addFiles,
    chooseAccount,
    chooseCategory,
    chooseMode,
    removeFile,
    confirmAll,
    retryFile,
    restart,
  } = useCheckInAction();

  let stepBody = (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <FileDropZone busy={busy} onFiles={addFiles} />

        {files.length > 0 && (
          <>
            <SentFilesCard
              files={files}
              busy={busy}
              nameById={nameById}
              accountOptionsFor={accountOptionsFor}
              onChooseAccount={chooseAccount}
              onRetry={retryFile}
              onRemove={removeFile}
            />
            <ExceptionsCard
              files={files}
              nameById={nameById}
              disabled={busy}
              onChooseCategory={chooseCategory}
              onChooseMode={chooseMode}
            />
          </>
        )}
      </div>
      <div className="space-y-4">
        <AccountsFreshness accounts={activeAccounts} />
        {files.length > 0 && (
          <ContinueCard
            read={summarizeImport(files).read}
            canContinue={canContinue && !busy}
            onContinue={openSummary}
          />
        )}
      </div>
    </div>
  );

  if (stage === 'summary') {
    stepBody = (
      <CheckInSummary
        files={files}
        nameById={nameById}
        before={before === undefined ? null : before}
        importing={importing}
        savings={savings}
        openBills={openBills}
        onConfirm={confirmAll}
        onBack={closeSummary}
      />
    );
  }

  const flow = (
    <div className="space-y-5">
      <CheckInStepper stage={stage} />
      {stepBody}
    </div>
  );

  return (
    <Fade>
      <Header title="Check-in" />
      <div className="min-h-0 overflow-y-auto">
        <div className="w-full max-w-[1120px] space-y-4 p-4 pb-40 md:px-7 md:py-6">
          <p aria-live="polite" className="sr-only">
            {describeProgress(files, importing, finished, balance)}
          </p>

          {accountsLoading ? (
            <Skeleton className="h-40 w-full" aria-label="Carregando contas" />
          ) : accountsError ? (
            <p role="alert" className="text-sm text-expense-strong">
              Não foi possível carregar as contas.
            </p>
          ) : activeAccounts.length === 0 ? (
            <NoActiveAccount />
          ) : finished && balance ? (
            <div className="space-y-5">
              <CheckInStepper stage="done" />
              <FinalSummary
                balance={balance}
                files={files}
                savingsChecks={savingsChecks}
                openBillChecks={openBillChecks}
                onRestart={restart}
              />
            </div>
          ) : (
            flow
          )}
        </div>
      </div>
    </Fade>
  );
};

export default CheckInPage;
