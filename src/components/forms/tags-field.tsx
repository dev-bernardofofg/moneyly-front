'use client';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  MAX_TAGS,
  TAG_MAX_LENGTH,
  TAGS_FULL_PLACEHOLDER,
  TAGS_PLACEHOLDER,
} from '@/constants/tags.constant';
import { addTags } from '@/lib/tags';
import type { ITagsFieldProps } from '@/types/components-forms.type';
import { X } from 'lucide-react';
import { useRef } from 'react';

export const TagsField = ({ id, value, onChange, text, onTextChange }: ITagsFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isFull = value.length >= MAX_TAGS;

  const commit = () => {
    if (!text) return;
    onChange(addTags(value, text));
    onTextChange('');
  };

  // A vírgula é lida do texto, não da tecla: o teclado do Android não informa qual foi.
  const handleText = (next: string) => {
    const comma = next.lastIndexOf(',');
    if (comma >= 0) onChange(addTags(value, next.slice(0, comma)));
    onTextChange(next.slice(comma + 1, comma + 1 + TAG_MAX_LENGTH));
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary" className="h-7 gap-0.5 pr-0.5 text-[13px]">
                {tag}
                <button
                  type="button"
                  aria-label={`Remover tag ${tag}`}
                  onClick={() => {
                    onChange(value.filter((item) => item !== tag));
                    inputRef.current?.focus();
                  }}
                  className="flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        ref={inputRef}
        id={id}
        value={text}
        autoComplete="off"
        enterKeyHint="done"
        readOnly={isFull}
        placeholder={isFull ? TAGS_FULL_PLACEHOLDER : TAGS_PLACEHOLDER}
        onChange={(event) => handleText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !text) return;
          event.preventDefault();
          commit();
        }}
      />
    </div>
  );
};
