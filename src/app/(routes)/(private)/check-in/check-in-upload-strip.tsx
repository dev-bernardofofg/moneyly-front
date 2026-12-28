import type { ICheckInUploadStripProps } from '@/types/routes-check-in.type';
import { Button } from '@/components/ui/button';
import { Upload } from 'lucide-react';

export const CheckInUploadStrip = ({ onPick }: ICheckInUploadStripProps) => (
  <div className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-primary-strong bg-highlight px-4 py-3 text-center md:flex-row md:items-center md:text-left">
    <Upload className="size-6 shrink-0 text-primary-strong max-md:hidden" aria-hidden />
    <div className="min-w-0 flex-1">
      <p className="text-[15px] font-semibold">
        <span className="max-md:hidden">Arraste os extratos para cá</span>
        <span className="md:hidden">Escolha os extratos</span>
      </p>
      <p className="text-[13px] text-muted-foreground">
        .ofx ou .pdf, todos de uma vez. Eu descubro a conta de cada um
      </p>
    </div>
    <Button type="button" className="min-h-11 md:min-h-9" onClick={onPick}>
      Escolher arquivos
    </Button>
  </div>
);
