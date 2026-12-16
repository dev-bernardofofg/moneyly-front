import { GoogleLogin } from '@react-oauth/google';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { GOOGLE_BUTTON_WIDTH } from '@/components/clickable/google-button.constant';
import type { GoogleAuthButtonProps } from '@/types/components-clickable.type';

// Botão oficial do Google, visível e sem sobreposição: o Google ignora cliques em iframe
// invisível (opacity 0) ou disparados por código, e isso falha de forma intermitente por navegador.
// color-scheme light: com o da página em dark o iframe do Google ganha fundo branco e vaza nas laterais.
export function GoogleAuthButton({
  onSuccess,
  isLoading,
  text = 'continue_with',
}: GoogleAuthButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(GOOGLE_BUTTON_WIDTH);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.min(Math.floor(entry.contentRect.width), GOOGLE_BUTTON_WIDTH));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex w-full justify-center [color-scheme:light]',
        isLoading && 'pointer-events-none opacity-60'
      )}
      inert={isLoading}
      aria-busy={isLoading}
    >
      <GoogleLogin
        width={width}
        theme="filled_black"
        size="large"
        shape="rectangular"
        text={text}
        onSuccess={({ credential }) => {
          if (credential) onSuccess(credential);
        }}
      />
    </div>
  );
}
