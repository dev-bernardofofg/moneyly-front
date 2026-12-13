import { Logo } from '@/components/elements/logo';

export const AuthBrandPanel = () => (
  <section className="hidden flex-[1.1] flex-col justify-between gap-10 bg-primary px-10 py-14 text-primary-foreground md:flex lg:px-16">
    <div className="flex items-center gap-3">
      <Logo size={40} variant="reverse" animate={false} />
      <span className="text-2xl font-semibold">Moneyly</span>
    </div>

    <div>
      <p className="max-w-[560px] text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] xl:text-[64px]">
        Saiba quanto pode gastar até receber novamente.
      </p>
      <p className="mt-5 max-w-[480px] text-lg leading-normal">
        Um copiloto para quem tem salário e renda variável. Menos planilha, mais certeza do que
        sobra.
      </p>
    </div>

    {/* Números de ilustração: ninguém está logado, não há saldo real para mostrar. */}
    <div aria-hidden className="max-w-[476px] rounded-[20px] bg-[hsl(0_0%_4%)] px-7 py-6">
      <p className="text-xs font-medium uppercase tracking-[0.04em] text-[#A3A394]">Saldo Livre</p>
      <p className="mt-1.5 text-[44px] font-semibold tabular-nums tracking-[-0.02em] text-[#F7F7EE]">
        R$ 19.743,20
      </p>
      <p className="mt-0.5 text-sm text-[#A3A394]">até 05/01 · ≈ R$ 731 por dia</p>
    </div>
  </section>
);
