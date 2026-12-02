import type { z } from 'zod';
import type { profileConfigFinanceFormSchema } from '@/app/(routes)/(private)/profile/profile-config-finance.schema';

export type ProfileConfigFinanceFormValues = z.infer<typeof profileConfigFinanceFormSchema>;

export interface ProfileConfigFinanceFormProps {
  defaultValues: ProfileConfigFinanceFormValues;
}
