import { GoogleLogin } from '@react-oauth/google';
import { cn } from '@/lib/utils';
import { BaseButton } from '@/components/clickable/base-button';
import { GOOGLE_BUTTON_WIDTH } from '@/components/clickable/google-button.constant';
import { GoogleIcon } from '@/components/elements/google-icon';
import type { GoogleAuthButtonProps } from '@/types/components-clickable.type';

export function GoogleAuthButton({
  onSuccess,
  isLoading,
  label = 'Continuar com Google',
}: GoogleAuthButtonProps) {
  return (
    <div className="group relative w-full overflow-hidden rounded-xl ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
      <BaseButton
        type="button"
        variant="outline"
        className="pointer-events-none h-12 w-full gap-2 rounded-xl group-hover:bg-muted"
        isLoading={isLoading}
        aria-hidden
        tabIndex={-1}
      >
        <GoogleIcon />
        {label}
      </BaseButton>

      {/* O clique precisa cair no botão do Google: ele não aceita clique disparado por código */}
      <div
        className={cn(
          'absolute inset-0 flex items-center justify-center opacity-0',
          isLoading && 'pointer-events-none'
        )}
        inert={isLoading}
      >
        {/* O Google desenha 40px de altura; a escala cobre os 48px do botão visível */}
        <div className="scale-y-120">
          <GoogleLogin
            width={GOOGLE_BUTTON_WIDTH}
            onSuccess={({ credential }) => {
              if (credential) onSuccess(credential);
            }}
          />
        </div>
      </div>
    </div>
  );
}
