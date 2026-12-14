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
import { cellOf, columnLabel } from './card-bills.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const InstallmentItemsTable = ({ bills, items }: InstallmentItemsTableProps) => {
  if (items.length === 0) {
    return (
      <p className="py-4 text-sm text-muted-foreground">Nenhuma compra parcelada neste cartão.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Compra</TableHead>
            {bills.map((bill) => (
              <TableHead key={bill.dueDate} scope="col" className="text-center">
                {columnLabel(bill)}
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
                    {cell ? cell.text : '—'}
                    {cell?.projected && <span className="sr-only"> previsto</span>}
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
