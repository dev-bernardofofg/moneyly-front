import type { IExportOvertimePdfParams } from '@/types/routes-overtime.type';
import { fetchOvertimeRecords } from './overtime-records';
import { reportFileName } from './overtime-report.helpers';

const download = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const exportOvertimePdf = async (params: IExportOvertimePdfParams) => {
  // react-pdf pesa ~500 KB: só carrega quando alguém exporta.
  const [records, { pdf }, { OvertimeReportDocument }, { registerReportFonts }] = await Promise.all(
    [
      fetchOvertimeRecords(params),
      import('@react-pdf/renderer'),
      import('./overtime-report.pdf'),
      import('./overtime-report.fonts'),
    ]
  );
  registerReportFonts(window.location.origin);

  // Chamado como função: pdf() quer o elemento <Document> de raiz, não um componente.
  const blob = await pdf(
    OvertimeReportDocument({
      records,
      month: params.month,
      year: params.year,
      ownerName: params.ownerName,
      companyName: params.companyName,
      logoSrc: `${window.location.origin}/logo-moneyly.png`,
      generatedAt: Date.now(),
    })
  ).toBlob();
  download(blob, `${reportFileName(params.month, params.year)}.pdf`);
};
