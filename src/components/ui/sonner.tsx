'use client';

import { useTheme } from 'next-themes';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      expand
      visibleToasts={9}
      icons={{
        success: <CircleCheck className="size-5 text-primary-strong" />,
        error: <CircleAlert className="size-5 text-expense-strong" />,
        info: <Info className="size-5 text-muted-foreground" />,
      }}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast:
            'group toast group-[.toaster]:rounded-2xl group-[.toaster]:bg-card group-[.toaster]:text-foreground group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:px-4 group-[.toaster]:py-3 group-[.toaster]:shadow-[0_8px_28px_rgba(0,0,0,0.35)]',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
