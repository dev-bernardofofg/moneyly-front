'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { EmptyState } from '@/components/states/empty-state';
import { TriangleAlert } from 'lucide-react';
import type { GlobalErrorProps } from '@/types/app.type';

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <EmptyState
        Icon={TriangleAlert}
        title="Algo deu errado"
        description={error.message || 'Ocorreu um erro inesperado. Tente novamente.'}
        className="max-w-md"
      >
        <BaseButton onClick={reset}>Tentar novamente</BaseButton>
      </EmptyState>
    </div>
  );
}
