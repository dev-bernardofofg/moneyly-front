'use client';

import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { ICategoryViewProps } from '@/types/routes-categories.type';
import { useRef } from 'react';
import { CategoryDetail } from './category-detail';
import {
  CATEGORY_DETAIL_LABEL,
  CATEGORY_SHEET_BODY_CLASS,
  CATEGORY_SHEET_CLASS,
} from './category.constant';

export const CategorySheet = ({ view }: ICategoryViewProps) => {
  const sheetRef = useRef<HTMLDivElement>(null);

  return (
    <Sheet
      open={view.isSheetOpen}
      onOpenChange={(open) => {
        if (!open) view.closeSheet();
      }}
    >
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        ref={sheetRef}
        className={cn(CATEGORY_SHEET_CLASS, 'outline-none')}
        onOpenAutoFocus={(event) => {
          // O primeiro foco seria uma coluna: um Enter trocaria o período do app.
          event.preventDefault();
          sheetRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          // Sem SheetTrigger o Radix não sabe para onde devolver o foco.
          event.preventDefault();
          view.focusSelected();
        }}
      >
        <SheetTitle className="sr-only">{CATEGORY_DETAIL_LABEL}</SheetTitle>
        <div className={CATEGORY_SHEET_BODY_CLASS}>
          <CategoryDetail view={view} />
        </div>
      </SheetContent>
    </Sheet>
  );
};
