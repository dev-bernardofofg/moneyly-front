import { cn } from '@/lib/utils';
import Link from 'next/link';
import type {
  LogoLockup,
  ILogoProps,
  LogoVariant,
  IMarkProps,
} from '@/types/components-elements.type';

const MARK_BG: Record<LogoVariant, string> = {
  solid: 'bg-primary',
  reverse: 'bg-[hsl(0_0%_4%)]',
};

const MARK_STROKE: Record<LogoVariant, string> = {
  solid: 'hsl(0 0% 4%)',
  reverse: 'hsl(74 90% 58%)',
};

const GLYPH_RATIO = 0.58;
const THIN_SIZE = 44;
const TINY_SIZE = 28;
const STROKE_DEFAULT = 2.8;
const STROKE_SMALL = 3.4;
const STROKE_TINY = 3.9;

const strokeFor = (size: number) => {
  if (size >= THIN_SIZE) return STROKE_DEFAULT;
  if (size >= TINY_SIZE) return STROKE_SMALL;
  return STROKE_TINY;
};

// M "sobra": perna direita curta e solta, com um ponto embaixo (o "livre para gastar").
const Mark = ({ size, variant, animate }: IMarkProps) => (
  <div
    className={cn(
      'flex items-center justify-center shrink-0',
      MARK_BG[variant],
      animate && 'animate-float'
    )}
    style={{ width: size, height: size, borderRadius: size * 0.172 }}
  >
    <svg
      viewBox="3.65 4 17 17"
      fill="none"
      stroke={MARK_STROKE[variant]}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ width: size * GLYPH_RATIO, height: size * GLYPH_RATIO }}
    >
      <path d="M5 19V6l7 8 7-8v7" />
      <circle
        cx="19"
        cy="18"
        r={size < TINY_SIZE ? 2.1 : 1.7}
        fill={MARK_STROKE[variant]}
        stroke="none"
      />
    </svg>
  </div>
);

export const Logo = ({
  className,
  fullName = false,
  href = false,
  animate = true,
  size = 36,
  variant = 'solid',
  lockup,
}: ILogoProps) => {
  let resolvedLockup: LogoLockup = fullName ? 'horizontal' : 'mark';
  if (lockup != null) resolvedLockup = lockup;
  const showWord = resolvedLockup !== 'mark';
  const stacked = resolvedLockup === 'stacked';

  const content = (
    <div className={cn('flex items-center justify-center gap-2', stacked && 'flex-col')}>
      <Mark size={size} variant={variant} animate={animate} />
      {showWord && (
        <span className="text-xl font-semibold tracking-[-0.01em] text-foreground">Moneyly</span>
      )}
    </div>
  );

  return (
    <div className={cn('flex items-center justify-center', className)}>
      {href ? (
        <Link href="/dashboard" className="flex items-center justify-center">
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
};
