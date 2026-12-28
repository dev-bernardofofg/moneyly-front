import { Section } from '@/components/cards/section';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { Landmark } from 'lucide-react';
import Link from 'next/link';

export const CheckInNoAccount = () => (
  <Section Icon={Landmark} title="Nenhuma conta ativa">
    <div className="space-y-3 py-2 text-sm text-muted-foreground">
      <p>Cadastre uma conta ou cartão para receber os extratos.</p>
      <Link href={ROUTES.ACCOUNTS} className={buttonVariants({ variant: 'default' })}>
        Cadastrar conta
      </Link>
    </div>
  </Section>
);
