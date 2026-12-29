import type { ICheckInFile, ICheckInFileActionsProps } from '@/types/routes-check-in.type';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { bringIntoView } from '@/lib/panel';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { CircleAlert, Clock, FileWarning, Loader2, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { trayFiles } from './check-in-file-tray.helpers';
import { describeFileHints } from './check-in-row-status.helpers';
import { MAX_ACCOUNT_BUTTONS } from './check-in.constant';
import { useFocusHandOff } from '@/hooks/use-focus-hand-off';

export const CheckInFileTray = ({
  files,
  busy,
  accountOptionsFor,
  onChooseAccount,
  onRemove,
  onFocusLost,
}: ICheckInFileActionsProps) => {
  const { choose, handleCloseFocus } = useFocusHandOff(onFocusLost);
  const listRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion();
  const items = trayFiles(files);
  const isReading = items.some(({ state }) => state === 'reading');

  // No celular a bandeja nasce abaixo da dobra, e escolher arquivos pareceria não fazer nada.
  useEffect(() => {
    if (isReading) bringIntoView(listRef.current, reducedMotion);
  }, [isReading, reducedMotion]);

  const handleRemove = (file: ICheckInFile) => {
    onRemove(file.id);
    onFocusLost();
  };

  if (items.length === 0) return null;

  return (
    // A margem de rolagem é a altura do botão fixo, que cobriria a bandeja.
    <ul ref={listRef} className="grid scroll-my-3 grid-cols-1 gap-2 max-md:scroll-mb-24">
      {items.map(({ file, state }) => {
        const name = file.source.name;
        const options = accountOptionsFor(file);
        const needsAccount = state === 'needsAccount';
        const failed = state === 'failed';

        return (
          <li
            key={file.id}
            aria-label={`Arquivo ${name}`}
            className={cn(
              'flex min-h-[52px] flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-3 py-2',
              needsAccount && 'border-warn/40 bg-warn/5',
              failed && 'border-expense/40 bg-expense/10'
            )}
          >
            {state === 'reading' && (
              <Loader2
                className="size-[18px] shrink-0 animate-spin text-primary-strong motion-reduce:animate-none"
                aria-hidden
              />
            )}
            {state === 'queued' && (
              <Clock className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
            )}
            {needsAccount && (
              <CircleAlert
                className="size-[18px] shrink-0 text-foreground dark:text-warn"
                aria-hidden
              />
            )}
            {failed && (
              <FileWarning className="size-[18px] shrink-0 text-expense-strong" aria-hidden />
            )}

            <div className={cn('min-w-0 flex-1', needsAccount && 'basis-40')}>
              <p className="truncate text-sm font-medium">{name}</p>
              {needsAccount && options.length > 0 && (
                <p className="text-[13px] text-muted-foreground">
                  De qual conta é? Da próxima vez eu já sei
                </p>
              )}
              {needsAccount && options.length === 0 && (
                <p className="text-[13px] text-muted-foreground">
                  <span>Nenhuma conta aceita este arquivo.</span>{' '}
                  <Link
                    href={ROUTES.ACCOUNTS}
                    className="inline-flex min-h-11 items-center font-medium text-primary-strong underline-offset-2 hover:underline md:min-h-8"
                  >
                    Criar em Contas
                  </Link>
                </p>
              )}
              {needsAccount &&
                describeFileHints(file).map((hint) => (
                  <p key={hint} className="text-[13px] text-muted-foreground">
                    {hint}
                  </p>
                ))}
              {failed && (
                <p role="alert" className="text-[13px] text-expense-strong">
                  {file.error}
                </p>
              )}
            </div>

            {state === 'reading' && (
              <span className="text-[13px] text-muted-foreground">lendo...</span>
            )}
            {state === 'queued' && (
              <span className="text-[13px] text-muted-foreground">na fila</span>
            )}

            {needsAccount && (
              <div className="ml-auto flex w-full min-w-0 items-center gap-2 md:w-auto">
                {options.length > 0 && options.length <= MAX_ACCOUNT_BUTTONS && (
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    {options.map((option) => (
                      <Button
                        key={option.value}
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-auto min-h-11 max-w-full whitespace-normal py-1.5 md:min-h-9"
                        disabled={busy}
                        onClick={() => {
                          onChooseAccount(file, option.value);
                          onFocusLost();
                        }}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                )}
                {options.length > MAX_ACCOUNT_BUTTONS && (
                  <Select
                    value=""
                    disabled={busy}
                    onValueChange={(accountId) => choose(() => onChooseAccount(file, accountId))}
                  >
                    <SelectTrigger
                      aria-label={`Conta de ${name}`}
                      className="min-w-0 flex-1 md:w-56 md:flex-none"
                    >
                      <SelectValue placeholder="Escolha a conta" />
                    </SelectTrigger>
                    <SelectContent onCloseAutoFocus={handleCloseFocus}>
                      {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="rowAction"
                  className="ml-auto size-11 shrink-0 md:size-9"
                  aria-label={`Remover ${name}`}
                  disabled={busy}
                  onClick={() => handleRemove(file)}
                >
                  <X className="size-4" aria-hidden />
                </Button>
              </div>
            )}
            {failed && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="min-h-11 md:min-h-9"
                aria-label={`Remover ${name}`}
                disabled={busy}
                onClick={() => handleRemove(file)}
              >
                Remover
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
