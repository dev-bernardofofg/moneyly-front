import { Logo } from '@/components/elements/logo';
import { LoaderCircle } from 'lucide-react';

export const LoadingScreen = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center justify-center gap-4">
        <Logo lockup="stacked" size={64} animate={false} />
        <LoaderCircle className="animate-spin size-8 text-primary-strong" aria-label="Carregando" />
      </div>
    </div>
  );
};
