'use client';

import { TagsField } from '@/components/forms/tags-field';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { addTags } from '@/lib/tags';
import { cn } from '@/lib/utils';
import type { ITransactionTagsPopoverProps } from '@/types/routes-transactions.type';
import { useId, useState } from 'react';
import { VISIBLE_TAGS } from './transaction.table.constant';
import { usePatchTransaction } from './use-patch-transaction';

export const TransactionTagsPopover = ({ transaction }: ITransactionTagsPopoverProps) => {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [text, setText] = useState('');
  const { patch, saving } = usePatchTransaction(transaction.id);

  let tags = transaction.tags;
  if (saving?.tags) tags = saving.tags;
  const hiddenCount = tags.length - VISIBLE_TAGS;
  let label = `Pôr tag em ${transaction.displayTitle}`;
  if (tags.length > 0) label = `Tags de ${transaction.displayTitle}: ${tags.join(', ')}`;

  const start = () => {
    if (saving) return;
    setDraft(transaction.tags);
    setText('');
    setOpen(true);
  };

  // Fechar é salvar: não há botão, e uma tag que já aparece no campo não pode se perder.
  const close = (next: string[]) => {
    setOpen(false);
    if (next.join() !== transaction.tags.join()) patch({ tags: next });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) start();
        else close(addTags(draft, text));
      }}
    >
      <PopoverTrigger
        aria-label={label}
        aria-busy={saving != null}
        className={cn(
          'flex h-8 max-w-full items-center gap-1 rounded-lg px-1 text-[13px] text-muted-foreground transition-opacity hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-busy:opacity-70',
          tags.length === 0 &&
            '[@media(hover:hover)]:opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100'
        )}
      >
        {tags.slice(0, VISIBLE_TAGS).map((tag) => (
          <Badge key={tag} variant="secondary" className="block max-w-20 truncate">
            {tag}
          </Badge>
        ))}
        {hiddenCount > 0 && <span className="tabular-nums">+{hiddenCount}</span>}
        {tags.length === 0 && '+ tag'}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="space-y-2 p-3"
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          close(draft);
        }}
      >
        <label htmlFor={fieldId} className="block text-sm font-medium">
          Tags
        </label>
        <TagsField
          id={fieldId}
          value={draft}
          onChange={setDraft}
          text={text}
          onTextChange={setText}
        />
      </PopoverContent>
    </Popover>
  );
};
