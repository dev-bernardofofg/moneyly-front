'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowDownCircleIcon } from 'lucide-react';
import type { MobileActionsMenuProps } from '@/types/components-layout.type';
import { renderActionsInDropdown } from './mobile-actions-menu.helpers';

export const MobileActionsMenu = ({ actions }: MobileActionsMenuProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ArrowDownCircleIcon className="size-6 text-slate-950 dark:text-white" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto max-w-56 space-y-1">
        {renderActionsInDropdown(actions)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
