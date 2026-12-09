'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { EmptyState } from '@/components/states/empty-state';
import type { PrivateErrorProps } from '@/types/routes-dashboard.type';
import { TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PrivateError({ error, reset }: PrivateErrorProps) {
  const router = useRouter();

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-8">
      <EmptyState
        Icon={TriangleAlert}
        title="Página com erro"
        description={error.message || 'Não foi possível carregar esta página.'}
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
