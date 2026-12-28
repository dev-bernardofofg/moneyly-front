'use client';

import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { SwapFade } from '@/components/motions/swap-fade';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useFileDrop } from '@/hooks/use-file-drop';
import { FN_UTILS_DATE } from '@/lib/date';
import type { ICheckInFile } from '@/types/routes-check-in.type';
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { useCheckInAction } from './check-in.action';
import { REVIEW_SWAP_CLASS } from './check-in.constant';
import { countOpenExceptions, describeProgress, summaryFiles } from './check-in.helpers';
import { CheckInConfirmCard } from './check-in-confirm-card';
import { CheckInDropOverlay } from './check-in-drop-overlay';
import { ExceptionsCard } from './check-in-exceptions';
import { CheckInFileTray } from './check-in-file-tray';
import { CheckInNoAccount } from './check-in-no-account';
import { CheckInResult } from './check-in-result';
import { CheckInTimeline } from './check-in-timeline';
import {
  buildTimeline,
  describeMissing,
  timelineTicks,
  timelineWindow,
} from './check-in-timeline.helpers';
import { CheckInUploadStrip } from './check-in-upload-strip';

const CheckInPage = () => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const titleRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: categories } = useGetCategories();
  const {
    files,
    reviewedFiles,
    stage,
    canReceive,
    canConfirm,
    busy,
    importing,
    finished,
    balance,
    activeAccounts,
    salary,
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
    restart,
  } = useCheckInAction();

  // Quando uma leitura começa, quem precisa ficar à vista é a bandeja: o título recebe o foco sem
  // puxar a página de volta para ele.
  const isShowingTray = useRef(false);
  const focusTitle = () => {
    titleRef.current?.focus({ preventScroll: isShowingTray.current });
    isShowingTray.current = false;
  };
  const pickFiles = () => inputRef.current?.click();

  const receiveFiles = (selected: File[]) => {
    isShowingTray.current = true;
    addFiles(selected);
    // O botão que abriu o seletor sai da tela.
    focusTitle();
  };

  const handleChooseAccount = (file: ICheckInFile, accountId: string) => {
    isShowingTray.current = true;
    chooseAccount(file, accountId);
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    // Limpar o value esvazia o FileList; copiar antes permite reenviar o mesmo arquivo.
    let selected: File[] = [];
    if (event.target.files != null) selected = Array.from(event.target.files);
    event.target.value = '';
    if (canReceive) receiveFiles(selected);
  };

  const handleRestart = () => {
    restart();
    focusTitle();
  };

  let dropCount = useFileDrop({ enabled: canReceive, onFiles: receiveFiles });
  if (!canReceive && !busy) dropCount = null;

  useEffect(() => {
    if (stage === 'done') titleRef.current?.focus();
  }, [stage]);

  const rows = buildTimeline({ accounts: activeAccounts, files, today });
  let title = describeMissing(rows);
  if (stage === 'done') title = 'Check-in concluído';

  let addMore: ReactNode = null;
  if (files.length > 0 && stage !== 'reading' && stage !== 'done') {
    addMore = (
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="min-h-11 md:min-h-9"
        disabled={busy}
        onClick={pickFiles}
      >
        + Outro arquivo
      </Button>
    );
  }

  let stageBody: ReactNode = null;
  if (stage === 'review') {
    stageBody = (
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ExceptionsCard
          files={reviewedFiles}
          nameById={nameById}
          disabled={busy}
          bankFields={{ openBills, savings }}
          onChooseCategory={chooseCategory}
          onChooseMode={chooseMode}
          onChooseSalary={salary.onChange}
        />
        {/* Sem exceções nem campos do banco, o card ao lado não existe. */}
        <div className="min-w-0 only:col-span-full">
          <CheckInConfirmCard
            files={reviewedFiles}
            openCount={countOpenExceptions(summaryFiles(reviewedFiles))}
            importing={importing}
            canConfirm={canConfirm}
            salary={salary}
            onConfirm={confirmAll}
          />
        </div>
      </div>
    );
  }
  if (stage === 'done' && balance) {
    let categoryNames: Map<string, string> | null = null;
    if (categories) categoryNames = new Map(categories.data.map(({ id, name }) => [id, name]));
    stageBody = (
      <CheckInResult
        balance={balance}
        files={files}
        categoryNames={categoryNames}
        savingsChecks={savingsChecks}
        openBillChecks={openBillChecks}
        onRestart={handleRestart}
      />
    );
  }

  let content = (
    <>
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept=".ofx,.pdf,application/x-ofx,application/pdf"
        aria-label="Extratos"
        onChange={handleInput}
      />
      <CheckInTimeline
        rows={rows}
        ticks={timelineTicks(timelineWindow(today))}
        title={title}
        titleRef={titleRef}
        action={addMore}
        busy={busy}
        accountOptionsFor={accountOptionsFor}
        onChooseAccount={handleChooseAccount}
        onRemove={removeFile}
        onFocusLost={focusTitle}
      >
        {files.length === 0 ? (
          <CheckInUploadStrip onPick={pickFiles} />
        ) : (
          <CheckInFileTray
            files={files}
            busy={busy}
            accountOptionsFor={accountOptionsFor}
            onChooseAccount={handleChooseAccount}
            onRemove={removeFile}
            onFocusLost={focusTitle}
          />
        )}
      </CheckInTimeline>
      <SwapFade swapKey={stage} className={REVIEW_SWAP_CLASS}>
        {stageBody}
      </SwapFade>
    </>
  );
  if (activeAccounts.length === 0) content = <CheckInNoAccount />;
  if (accountsError) {
    content = (
      <p role="alert" className="text-sm text-expense-strong">
        Não foi possível carregar as contas.
      </p>
    );
  }
  if (accountsLoading) {
    content = <Skeleton className="h-40 w-full" aria-label="Carregando contas" />;
  }

  return (
    <Fade>
      <Header title="Check-in" />
      <div className="min-h-0 overflow-y-auto">
        <div className="w-full max-w-[1120px] space-y-3 p-3 pb-40 md:px-5 md:py-4">
          <p aria-live="polite" className="sr-only">
            {describeProgress({ files, importing, finished, balance })}
          </p>
          {content}
        </div>
      </div>
      <CheckInDropOverlay count={dropCount} busy={busy} importing={importing} />
    </Fade>
  );
};

export default CheckInPage;
