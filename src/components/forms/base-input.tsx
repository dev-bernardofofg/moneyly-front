import { FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn, mergeRefs } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import React, { forwardRef, useRef, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import type { IBaseInput, MoneyIconProps, WithDisplayName } from '@/types/components-forms.type';
import { maskMoney } from './base-input.helpers';
import {
  MONEY_INPUT_MAX_LENGTH,
  SIGNED_MONEY_INPUT_MAX_LENGTH,
} from '@/schemas/form-limits.constant';

const MoneyIcon = ({ className }: MoneyIconProps) => (
  <span className={cn('font-medium text-muted-foreground', className)}>R$</span>
);

function BaseInputInner<T extends FieldValues>(
  {
    control,
    name,
    label = '',
    placeholder,
    Icon,
    description = '',
    type = 'text',
    readOnly = false,
    showError = true,
    className = '',
    rightElement,
    isLoading,
    autoFocus,
    allowNegative = false,
    onValueChange,
    ...rest
  }: IBaseInput<T>,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isPassword = type === 'password';
  const isMoney = type === 'money';
  const inputType = isPassword && showPassword ? 'text' : isMoney ? 'text' : type;
  let moneyMaxLength = MONEY_INPUT_MAX_LENGTH;
  if (allowNegative) moneyMaxLength = SIGNED_MONEY_INPUT_MAX_LENGTH;

  const displayIcon = Icon || (isMoney ? MoneyIcon : undefined);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          if (isMoney) {
            const maskedValue = maskMoney(e.target.value, allowNegative);
            field.onChange(maskedValue);
            onValueChange?.(maskedValue);
          } else {
            field.onChange(e);
            onValueChange?.(e.target.value);
          }
        };
        return (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <FormItem>
              {label && (
                <div className="flex justify-between gap-2">
                  <FormLabel className={cn(fieldState.error && showError && 'text-destructive')}>
                    {label}
                  </FormLabel>
                  {fieldState.error && showError && (
                    <span className="text-xs font-medium text-destructive">
                      {fieldState.error.message}
                    </span>
                  )}
                </div>
              )}
              {/* FormControl no <input>: é ele que recebe o id do <label> e o aria-invalid. */}
              {isLoading ? (
                <div className="w-full h-11 flex items-center justify-center bg-background rounded border border-border">
                  <LoaderCircle className="animate-spin size-5 opacity-40" />
                </div>
              ) : (
                <motion.div
                  className={cn(
                    'relative group rounded-[10px] border focus-within:border-primary-strong focus-within:ring-[3px] focus-within:ring-primary-strong/30 focus-within:outline-hidden  bg-card border-border text-muted-foreground',
                    displayIcon && 'pl-8',
                    (isPassword || readOnly) && 'pr-10',
                    rightElement && 'pr-24',
                    className
                  )}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 20,
                  }}
                >
                  <FormControl>
                    <Input
                      tabIndex={0}
                      placeholder={placeholder}
                      {...field}
                      value={
                        isMoney && field?.value
                          ? maskMoney(field.value, allowNegative)
                          : field?.value || ''
                      }
                      ref={mergeRefs(ref, field.ref, inputRef)}
                      type={inputType}
                      readOnly={readOnly}
                      autoFocus={autoFocus}
                      onChange={handleChange}
                      // Antes do rest: quem usa o campo pode sobrescrever.
                      // Teclado numérico do iOS não tem "-": campo com sinal usa o teclado padrão.
                      inputMode={isMoney && !allowNegative ? 'numeric' : undefined}
                      maxLength={isMoney ? moneyMaxLength : undefined}
                      className="h-11 w-full bg-transparent dark:bg-transparent border-none outline-hidden ring-0 focus:ring-0 focus-visible:ring-0 focus-within:ring-0 focus:border-none focus-within:border-none focus-visible:border-none active:border-none active:ring-0 active:outline-hidden focus:outline-hidden focus-visible:outline-hidden px-3 py-2 text-base placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 placeholder:text-sm"
                      {...rest}
                    />
                  </FormControl>
                  {displayIcon &&
                    React.createElement(displayIcon, {
                      className:
                        'absolute left-3 top-1/2 -translate-y-1/2 size-5 text-muted-foreground group-focus-within:text-input-hover leading-tight',
                    })}
                  {isPassword && (
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-muted-foreground hover:text-foreground group-focus-within:text-input-hover"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  )}
                  {rightElement && (
                    <div className="absolute right-0 top-0 h-full">{rightElement}</div>
                  )}
                </motion.div>
              )}
              {description && <FormDescription>{description}</FormDescription>}
            </FormItem>
          </motion.div>
        );
      }}
    />
  );
}

export const BaseInput = forwardRef(BaseInputInner) as (<T extends FieldValues>(
  props: IBaseInput<T> & React.RefAttributes<HTMLInputElement>
) => React.ReactElement | null) &
  WithDisplayName;

BaseInput.displayName = 'BaseInput';
