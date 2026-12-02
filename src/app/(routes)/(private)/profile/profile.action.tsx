import { useAuth } from '@/contexts/auth-provider';

export const useProfileAction = () => {
  const { user } = useAuth();

  let financialDayStart = '';
  if (user?.financialDayStart != null) financialDayStart = user.financialDayStart.toString();
  let financialDayEnd = '';
  if (user?.financialDayEnd != null) financialDayEnd = user.financialDayEnd.toString();
  const financeDefaultValues = { financialDayStart, financialDayEnd };

  return { user, financeDefaultValues };
};
