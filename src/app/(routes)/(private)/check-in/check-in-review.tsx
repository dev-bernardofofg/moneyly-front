'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import {
  accountIdOf,
  billRowsTotal,
  describeDiscardedRows,
  describeImportResult,
  hasMissingCategory,
  summarizeImport,
} from './check-in.helpers';
import { ACCOUNT_CHANGEABLE } from './check-in.constant';
import { FileText } from 'lucide-react';
import { useState } from 'react';
import type {
  BillSummaryProps,
  CheckInFileCardProps,
  SentFilesCardProps,
  CheckInStatus,
} from '@/types/routes-check-in.type';

const STATUS_LABEL: Record<CheckInStatus, string> = {
  previewing: 'Lendo...',
  needsAccount: 'Escolha a conta',
  ready: 'Pronto',
  review: 'Revisar',
  failed: 'Erro',
  confirming: 'Importando...',
  done: 'Importado',
  confirmFailed: 'Não importado',
};

const REMOVABLE: CheckInStatus[] = ['needsAccount', 'ready', 'review', 'failed', 'confirmFailed'];

const money = FN_UTILS_NUMBERS.formatCurrency;

const BillSummary = ({ file }: BillSummaryProps) => {
  const { bill, items } = file.preview!;
  if (!bill) return null;

  const rowsTotal = billRowsTotal(items);

  return (
    <div className="rounded-md border p-3 text-sm">
      <p>
        Fatura com vencimento em{' '}
        <span className="font-medium">
          {FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, 'dd/MM/yyyy')}
        </span>
        {bill.total != null && (
          <>
            {' · total '}
            <span className="font-medium">{money(bill.total)}</span>
          </>
        )}
        . Todas as linhas contam nessa fatura, inclusive parcelas de compras antigas.
      </p>
      {items.length > 0 && bill.total != null && bill.total !== rowsTotal && (
        <p role="alert" className="mt-1 text-expense-strong">
          A soma das compras lidas ({money(rowsTotal)}) não bate com o total da fatura. Confira
          antes de importar.
        </p>
      )}
    </div>
  );
};

const describeFile = (file: CheckInFileCardProps['file'], accountName?: string) => {
  if (!file.preview || file.status === 'needsAccount' || file.status === 'previewing') return '';
  const { read, from, through } = summarizeImport([file]);
  const period = [from, through]
    .filter(Boolean)
    .map((date) => FN_UTILS_DATE.formatInBusinessTZ(date!, 'dd/MM'))
    .join(' a ');
  return [accountName, `${read} ${read === 1 ? 'lançamento' : 'lançamentos'}`, period]
    .filter(Boolean)
    .join(' · ');
};

export const CheckInFileCard = ({
  file,
  busy,
  accountOptions,
  accountName,
  onChooseAccount,
  onRetry,
  onRemove,
}: CheckInFileCardProps) => {
  const { preview, status, error, result } = file;
  const name = file.source.name;
  const missingCategory = hasMissingCategory(file);
  const meta = describeFile(file, accountName);
  const [changingAccount, setChangingAccount] = useState(false);
  const canChangeAccount = ACCOUNT_CHANGEABLE.includes(status) && accountOptions.length > 1;
  const needsAccount = status === 'needsAccount';
  let selectedAccountId = '';
  if (!needsAccount) selectedAccountId = accountIdOf(file);

  const chooseAccount = (accountId: string) => {
    setChangingAccount(false);
    onChooseAccount(accountId);
  };

  let accountHint = 'Ao trocar, o arquivo é lido de novo e as categorias voltam ao sugerido.';
  if (needsAccount) {
    accountHint = 'Conta nova neste arquivo. Depois de importar, o Moneyly a reconhece sozinho.';
    if (accountOptions.length === 0) {
      accountHint = 'Nenhuma conta aceita este arquivo. Crie uma em Contas.';
    }
  }

  return (
    <li aria-label={`Arquivo ${name}`} className="mt-4 space-y-3">
      <div className="flex items-center gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-muted"
          aria-hidden
        >
          <FileText className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium">{name}</p>
          {meta && <p className="text-[13px] text-muted-foreground">{meta}</p>}
        </div>
        <Badge variant={error ? 'destructive' : 'outline'}>{STATUS_LABEL[status]}</Badge>
        {REMOVABLE.includes(status) && (
          <BaseButton type="button" size="sm" variant="ghost" disabled={busy} onClick={onRemove}>
            Remover
          </BaseButton>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-expense-strong">
          {error}
        </p>
      )}

      {canChangeAccount && (
        <BaseButton
          type="button"
          size="sm"
          variant="ghost"
          disabled={busy}
          aria-expanded={changingAccount}
          onClick={() => setChangingAccount((open) => !open)}
        >
          Trocar conta
        </BaseButton>
      )}

      {(needsAccount || (canChangeAccount && changingAccount)) && (
        <div className="space-y-1">
          <Select value={selectedAccountId} disabled={busy} onValueChange={chooseAccount}>
            <SelectTrigger aria-label={`Conta de ${name}`}>
              <SelectValue placeholder="Escolha a conta" />
            </SelectTrigger>
            <SelectContent>
              {accountOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{accountHint}</p>
        </div>
      )}

      {preview?.bill && status !== 'done' && <BillSummary file={file} />}

      {preview != null && preview.discardedRows > 0 && status !== 'done' && (
        <p className="text-sm text-muted-foreground">
          {describeDiscardedRows(preview.discardedRows)}
        </p>
      )}

      {result && <p className="text-sm text-muted-foreground">{describeImportResult(result)}</p>}

      {missingCategory && status !== 'done' && (
        <p role="alert" className="text-sm text-expense-strong">
          Escolha a categoria de todas as linhas para importar este arquivo.
        </p>
      )}

      {status === 'confirmFailed' && (
        <BaseButton
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || missingCategory}
          onClick={onRetry}
        >
          Tentar novamente
        </BaseButton>
      )}
    </li>
  );
};

export const SentFilesCard = ({
  files,
  busy,
  nameById,
  accountOptionsFor,
  onChooseAccount,
  onRetry,
  onRemove,
}: SentFilesCardProps) => {
  const read = files.filter((file) => file.preview !== null && file.status !== 'needsAccount');

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Arquivos enviados</h2>
        <span className="text-[13px] text-muted-foreground">
          {read.length} de {files.length} {files.length === 1 ? 'lido' : 'lidos'}
        </span>
      </div>
      <ul aria-label="Arquivos do check-in">
        {files.map((file) => (
          <CheckInFileCard
            key={file.id}
            file={file}
            busy={busy}
            accountOptions={accountOptionsFor(file)}
            accountName={nameById.get(accountIdOf(file))}
            onChooseAccount={(accountId) => onChooseAccount(file, accountId)}
            onRetry={() => onRetry(file)}
            onRemove={() => onRemove(file.id)}
          />
        ))}
      </ul>
    </section>
  );
};
