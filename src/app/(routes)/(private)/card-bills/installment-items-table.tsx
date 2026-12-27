import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { InstallmentItemsTableProps } from '@/types/routes-card-bills.type';
import { FORECAST_MARK, SITUATION_LABEL } from './card-bills.constant';
import { legacySituation, cellOf, columnLabel } from './card-bills.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const InstallmentItemsTable = ({ bills, items }: InstallmentItemsTableProps) => {
  if (items.length === 0) {
    return (
      <p className="py-4 text-sm text-muted-foreground">Nenhuma compra parcelada neste cartão.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table aria-label="Parcelas de cada compra por fatura">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Compra</TableHead>
            {bills.map((bill) => (
              <TableHead key={bill.dueDate} scope="col" className="h-auto py-2 text-center">
                <span className="block">{columnLabel(bill)}</span>
                <span className="block text-xs font-normal">
                  {SITUATION_LABEL[legacySituation(bill)]}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={`${item.title}:${item.count}:${item.amount}`}>
              <TableHead scope="row" className="h-auto py-2 font-normal">
                <span className="block font-medium text-foreground">{item.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.count}x {money(item.amount)}
                </span>
              </TableHead>
              {bills.map((bill) => {
                const cell = cellOf(item, bill.dueDate);
                return (
                  <TableCell
                    key={bill.dueDate}
                    className={cn(
                      'text-center tabular-nums',
                      (!cell || cell.projected) && 'text-muted-foreground'
                    )}
                  >
                    {!cell && '—'}
                    {cell && !cell.projected && cell.text}
                    {/* Marca visível além do tom: cor não é a única pista. */}
                    {cell?.projected && (
                      <>
                        <span>{`${cell.text}${FORECAST_MARK}`}</span>
                        <span className="sr-only"> previsto</span>
                      </>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
