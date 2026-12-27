'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { EmptyState } from '@/components/states/empty-state';
import type { IPrivateErrorProps } from '@/types/routes-dashboard.type';
import { describeBoundaryError } from '@/lib/errors';
import { TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PrivateError({ error, reset }: IPrivateErrorProps) {
  const router = useRouter();

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-8">
      <EmptyState
        Icon={TriangleAlert}
        title="Página com erro"
        description={describeBoundaryError('Não foi possível carregar esta página.', error.digest)}
        className="max-w-md"
      >
        <BaseButton variant="outline" onClick={() => router.push('/dashboard')}>
          Ir ao dashboard
        </BaseButton>
        <BaseButton onClick={reset}>Tentar novamente</BaseButton>
      </EmptyState>
    </div>
  );
}
