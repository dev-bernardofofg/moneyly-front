import { toast } from 'sonner';
import { ERROR_TOAST_DURATION_MS } from '@/constants/toast.constant';

export const toastError = (message: string, options?: Parameters<typeof toast.error>[1]) =>
  toast.error(message, { duration: ERROR_TOAST_DURATION_MS, ...options });
