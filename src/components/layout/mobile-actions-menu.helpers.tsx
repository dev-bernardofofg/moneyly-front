import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Children, isValidElement, ReactNode } from 'react';

export const renderActionsInDropdown = (actions: ReactNode): ReactNode => {
  if (!actions) return null;

  if (Array.isArray(actions)) {
    return Children.map(actions, (child, index) => {
      if (isValidElement(child)) {
        return (
          <DropdownMenuItem key={index} asChild>
            {child}
          </DropdownMenuItem>
        );
      }
      return child;
    });
  }

  if (isValidElement(actions)) {
    return <DropdownMenuItem asChild>{actions}</DropdownMenuItem>;
  }

  return actions;
};
