'use client';

import { useAuth } from '@/contexts/auth-provider';
import { toastError } from '@/lib/toast';
import type { IUseOvertimeExportInput } from '@/types/routes-overtime.type';
import { useState } from 'react';
import { toast } from 'sonner';
import { exportOvertimeCsv } from './overtime-export';
import { exportOvertimePdf } from './overtime-report.export';

export const useOvertimeExport = ({
  monthYear,
  companyId,
  companyName,
}: IUseOvertimeExportInput) => {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const { user } = useAuth();
  const { month, year } = monthYear;
  let filteredId: string | undefined;
  if (companyId) filteredId = companyId;

  const exportCsv = async () => {
    try {
      await exportOvertimeCsv({ month, year, companyId: filteredId });
      toast.success('CSV exportado com sucesso');
    } catch {
      toastError('Falha ao exportar CSV');
    }
  };

  const exportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportOvertimePdf({
        month,
        year,
        companyId: filteredId,
        companyName,
        ownerName: user?.name,
      });
      toast.success('PDF exportado com sucesso');
    } catch {
      toastError('Falha ao exportar PDF');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return { isExportingPdf, exportCsv, exportPdf };
};
