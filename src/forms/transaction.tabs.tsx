import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';

export const TransactionTabs = () => {
  return (
    <Tabs defaultValue="transaction">
      <TabsList className="grid w-full grid-cols-2 transition-colors duration-300 bg-muted border-border">
        <TabsTrigger
          value="transaction"
          className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-medium transition-colors duration-300 text-muted-foreground"
        >
          Transação comum
        </TabsTrigger>
        <TabsTrigger
          value="recurring-transaction"
          className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-medium transition-colors duration-300 text-muted-foreground"
        >
          Transação Recorrente
        </TabsTrigger>
      </TabsList>

      <TabsContent value="transaction">
        <UpsertTransactionForm />
      </TabsContent>

      <TabsContent value="recurring-transaction">
        <UpsertTransactionRecurringForm />
      </TabsContent>
    </Tabs>
  );
};
