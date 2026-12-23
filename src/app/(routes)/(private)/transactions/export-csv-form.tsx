'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { usePeriods } from '@/hooks/use-periods';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { getTransactionsExport } from '@/api/generated/hooks/transactions/transactions';
import { GetTransactionsExportQueryParamsTypeEnumKey } from '@/api/generated/types/GetTransactionsExport';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';

export const ExportCsvForm = () => {
  const { periods, selectedPeriodId } = usePeriods();
  const [loading, setLoading] = useState(false);
  let initialPeriodId = 'all';
  if (selectedPeriodId != null) initialPeriodId = selectedPeriodId;
  const [periodId, setPeriodId] = useState<string>(initialPeriodId);
  const [type, setType] = useState<GetTransactionsExportQueryParamsTypeEnumKey | 'all'>('all');

  const handleExport = async () => {
    setLoading(true);
    try {
      const csv = await getTransactionsExport({
        periodId: periodId === 'all' ? undefined : periodId,
        type: type === 'all' ? undefined : type,
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `transacoes-${FN_UTILS_DATE.today()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exportado com sucesso');
    } catch (err) {
      console.error('[ExportCsv]', err);
      toastError(getErrorMessage(err as any) || 'Falha ao exportar CSV');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <Label>Período</Label>
        <Select value={periodId} onValueChange={setPeriodId}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os períodos</SelectItem>
            {periods.map((p: FinancialPeriodSummary) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Tipo</Label>
        <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="income">Entradas</SelectItem>
            <SelectItem value="expense">Saídas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <BaseButton onClick={handleExport} isLoading={loading} className="mt-2">
        <Download className="size-4" />
        Exportar
      </BaseButton>
    </div>
  );
};
