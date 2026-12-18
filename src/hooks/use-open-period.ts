import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';

export const useOpenPeriod = () => {
  const { data } = useGetUserFinancialPeriods();
  return data?.data?.find((period) => period.isOpen);
};
