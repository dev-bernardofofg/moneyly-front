import { useAuth } from '@/contexts/auth-provider';
import { queryClient } from '@/contexts';
import { getErrorMessage, setFormFieldErrors } from '@/lib/errors';
import {
  usePostAuthGoogle,
  usePostAuthSignIn,
  usePostAuthSignUp,
} from '@/api/generated/hooks/auth/auth';
import {
  getGetOverviewDashboardQueryKey,
  getOverviewDashboard,
} from '@/api/generated/hooks/overview/overview';
import { CustomAxiosError } from '@/types/error.type';
import { useRouter, useSearchParams } from 'next/navigation';
import { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { getSafeRedirect } from '@/lib/routes';
import { AUTH_NEXT_PARAM } from './auth.constant';

const prefetchDashboard = () => {
  queryClient.prefetchQuery({
    queryKey: getGetOverviewDashboardQueryKey(),
    queryFn: ({ signal }) => getOverviewDashboard(undefined, signal),
    staleTime: 30_000,
  });
};

export const useAuthActions = <T extends FieldValues>(form: UseFormReturn<T>) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuth();
  const redirectTo = getSafeRedirect(searchParams.get(AUTH_NEXT_PARAM));

  const { mutate: signInMutate, isPending: signInPending } = usePostAuthSignIn({
    mutation: {
      onSuccess: (data) => {
        setAuth(data);
        prefetchDashboard();
        let message = 'Login realizado com sucesso';
        if (data.message != null) message = data.message;
        toast.success(message);
        router.push(redirectTo);
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
        setFormFieldErrors(error, form.setError, ['email', 'password'] as Path<T>[]);
      },
    },
  });

  const { mutate: googleMutate, isPending: googlePending } = usePostAuthGoogle({
    mutation: {
      onSuccess: (data) => {
        setAuth(data);
        prefetchDashboard();
        toast.success('Login com Google realizado com sucesso.');
        router.push(redirectTo);
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  const { mutate: signUpMutate, isPending: signUpPending } = usePostAuthSignUp({
    mutation: {
      onSuccess: (data) => {
        setAuth(data);
        prefetchDashboard();
        toast.success('Conta criada com sucesso. Você será redirecionado..');
        router.push(redirectTo);
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
        setFormFieldErrors(error, form.setError, ['name', 'email', 'password'] as Path<T>[]);
      },
    },
  });

  return {
    signIn: {
      mutate: signInMutate,
      isPending: signInPending,
    },
    google: {
      mutate: googleMutate,
      isPending: googlePending,
    },
    signUp: {
      mutate: signUpMutate,
      isPending: signUpPending,
    },
  };
};
