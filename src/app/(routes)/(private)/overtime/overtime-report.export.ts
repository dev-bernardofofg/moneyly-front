import type { IExportOvertimePdfParams } from '@/types/routes-overtime.type';
import { downloadBlob } from './overtime-export';
import { fetchOvertimeRecords } from './overtime-records';
import { reportFileName } from './overtime-report.helpers';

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
  downloadBlob(blob, `${reportFileName(params.month, params.year)}.pdf`);
};
