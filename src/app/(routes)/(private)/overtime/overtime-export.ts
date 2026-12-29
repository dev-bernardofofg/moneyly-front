import { getOvertimeExport } from '@/api/generated/hooks/overtime/overtime';
import type { IExportOvertimeCsvParams } from '@/types/routes-overtime.type';
import { reportFileName } from './overtime-report.helpers';
import { CSV_BOM, CSV_MIME_TYPE } from './overtime.constant';

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// O XHR descarta o BOM que o back manda, e sem ele o Excel quebra os acentos.
export const withBom = (csv: string) => {
  if (csv.startsWith(CSV_BOM)) return csv;
  return `${CSV_BOM}${csv}`;
};

export const exportOvertimeCsv = async ({ month, year, companyId }: IExportOvertimeCsvParams) => {
  const csv = await getOvertimeExport({ month, year, companyId });
  const blob = new Blob([withBom(csv)], { type: CSV_MIME_TYPE });
  downloadBlob(blob, `${reportFileName(month, year)}.csv`);
};
