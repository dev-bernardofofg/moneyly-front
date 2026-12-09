import { Logo } from '@/components/elements/logo';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-8 text-center">
      <Logo fullName animate={false} />
      <p
        aria-hidden
        className="text-[64px] font-semibold leading-none tracking-[-0.03em] text-muted-foreground"
      >
        404
      </p>
      <div className="space-y-2">
        <h1 className="text-[22px] font-semibold leading-tight text-foreground">
          Página não encontrada
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          O endereço que você abriu não existe ou foi movido.
        </p>
      </div>
      <Link href={ROUTES.DASHBOARD} className={buttonVariants({ variant: 'default' })}>
        Ir para o início
      </Link>
    </main>
  );
}
