import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { ICheckInTimelineRowProps } from '@/types/routes-check-in.type';
import Link from 'next/link';
import { CheckInFileMenu } from './check-in-file-menu';
import { describeRow } from './check-in-row-status.helpers';
import { CheckInTimelineBar } from './check-in-timeline-bar';
import {
  NOTICE_TONE_CLASS,
  ROW_TONE_CLASS,
  TIMELINE_GRID_CLASS,
} from './check-in-timeline.constant';

export const CheckInTimelineRow = ({ row, ...menu }: ICheckInTimelineRowProps) => {
  const { name, lastImport, files } = row;
  const { tone, title, detail, income, expense, notices } = describeRow(row);
  const hasFiles = files.length > 0;
  let fileLabel = `${files.length} arquivos`;
  if (files.length === 1) fileLabel = files[0]!.source.name;
  // Fatura que não bate só aparece depois da leitura: o leitor de tela precisa saber.
  const isBillWarning = hasFiles && tone === 'warning';

  return (
    <li
      aria-label={`Conta ${name}`}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-t border-border py-2',
        TIMELINE_GRID_CLASS
      )}
    >
      <div className="min-w-0">
        <Link
          href={ROUTES.ACCOUNTS}
          className="block w-fit max-w-full truncate rounded-sm py-0.5 text-sm font-medium underline-offset-2 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {name}
        </Link>
        <p role={isBillWarning ? 'alert' : undefined} className="sr-only">
          {title}, {lastImport}
        </p>
        <div className="flex min-w-0 items-center gap-1 text-[13px] text-muted-foreground">
          {hasFiles ? (
            <>
              <span className="truncate" title={fileLabel}>
                {fileLabel}
              </span>
              <CheckInFileMenu files={files} {...menu} />
            </>
          ) : (
            <span aria-hidden className="truncate">
              {lastImport}
            </span>
          )}
        </div>
      </div>

      <div className="min-w-0 max-w-44 text-right text-[13px] tabular-nums md:col-start-3 md:row-start-1 md:max-w-none">
        <p aria-hidden className={ROW_TONE_CLASS[tone]}>
          {title}
        </p>
        {(income > 0 || expense > 0) && (
          <p className="flex flex-wrap justify-end gap-x-1.5 text-muted-foreground">
            {income > 0 && (
              <span>
                <span className="sr-only">Entradas: </span>
                <span className="text-income-strong">
                  + {FN_UTILS_NUMBERS.formatCurrency(income)}
                </span>
              </span>
            )}
            {expense > 0 && (
              <span>
                <span className="sr-only">Saídas: </span>
                <span>− {FN_UTILS_NUMBERS.formatCurrency(expense)}</span>
              </span>
            )}
          </p>
        )}
        {detail && <p className="text-muted-foreground">{detail}</p>}
      </div>

      {notices.length > 0 && (
        <div className="col-span-2 row-start-3 text-[13px] md:col-start-2 md:row-start-2 md:text-right">
          {notices.map((notice) => (
            <p
              key={`${notice.fileId}:${notice.text}`}
              role={notice.tone === 'error' ? 'alert' : undefined}
              className={cn('wrap-anywhere', NOTICE_TONE_CLASS[notice.tone])}
            >
              {notice.text}
            </p>
          ))}
        </div>
      )}

      <div className="col-span-2 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1">
        <CheckInTimelineBar row={row} />
      </div>
    </li>
  );
};
