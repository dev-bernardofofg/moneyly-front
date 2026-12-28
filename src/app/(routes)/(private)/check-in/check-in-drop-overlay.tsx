import type { ICheckInDropOverlayProps } from '@/types/routes-check-in.type';
import { Upload } from 'lucide-react';

export const CheckInDropOverlay = ({ count, busy, importing }: ICheckInDropOverlayProps) => {
  if (count === null) return null;

  let title = 'Solte em qualquer lugar';
  if (busy) title = 'Espere terminar de ler';
  if (importing) title = 'Espere terminar de salvar';

  return (
    // Sem pointer-events: o overlay não pode entrar na contagem de dragenter/dragleave.
    <div
      role="status"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary-strong bg-background/90 p-6 text-center"
    >
      <Upload className="size-8 text-primary-strong" aria-hidden />
      <p className="text-2xl font-semibold">{title}</p>
      {!busy && (
        <p className="text-sm text-muted-foreground">
          {count} {count === 1 ? 'arquivo' : 'arquivos'}
        </p>
      )}
    </div>
  );
};
