import { motion } from 'framer-motion';
import type { FieldValues } from 'react-hook-form';

import { FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import type { IBaseSelect } from '@/types/components-forms.type';

export const BaseSelect = <T extends FieldValues>({
  control,
  name,
  label,
  placeholder = 'Selecione uma opção',
  options = [],
  optionGroups = [],
  description,
  disabled = false,
  isLoading = false,
  selectDate = false,
  className,
  type = 'default',
  emptyMessage = 'Nenhuma opção disponível',
}: IBaseSelect<T>) => {
  const isFullDate = type === 'full-date';

  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={cn('relative w-full', className)}>
          {label && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-between"
            >
              <FormLabel className={cn(fieldState.error && 'text-destructive')}>{label}</FormLabel>
              {fieldState.error && (
                <span className="text-xs font-medium text-destructive">
                  {fieldState.error.message}
                </span>
              )}
            </motion.div>
          )}

          {/* FormControl no trigger: é o elemento focável que o <label> nomeia. */}
          {isLoading ? (
            <div className="relative w-full rounded-[10px] border border-border bg-card overflow-hidden">
              <div className="h-10 px-3 flex items-center justify-between">
                {/* shimmer de texto */}
                <div className="h-3.5 w-2/5 rounded-sm bg-muted animate-pulse" />
                {/* chevron fantasma */}
                <ChevronDown className="size-4 opacity-50" />
              </div>
            </div>
          ) : (
            <Select
              value={field.value ? String(field.value) : ''}
              onValueChange={field.onChange}
              disabled={disabled || Boolean(selectDate)}
            >
              <motion.div
                className="relative group rounded-[10px] border focus-within:border-primary-strong focus-within:ring-[3px] focus-within:ring-primary-strong/30 focus-within:outline-hidden bg-background border-input text-muted-foreground"
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 20,
                }}
              >
                <FormControl>
                  <SelectTrigger className="h-11 w-full bg-transparent border-none outline-hidden ring-0 focus:ring-0 focus-visible:ring-0 focus-within:ring-0 focus:border-none focus-within:border-none focus-visible:border-none active:border-none active:ring-0 active:outline-hidden focus:outline-hidden focus-visible:outline-hidden px-3 py-2 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50">
                    <SelectValue placeholder={placeholder} />
                  </SelectTrigger>
                </FormControl>
              </motion.div>

              <SelectContent>
                {optionGroups.length > 0 ? (
                  optionGroups.map((group) => (
                    <SelectGroup key={group.label}>
                      <SelectLabel>{group.label}</SelectLabel>
                      {group.options.map((option) => (
                        <SelectItem key={option.value} value={String(option.value)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))
                ) : isFullDate ? (
                  days.map((day) => (
                    <SelectItem key={day} value={String(day)}>
                      {day.toString()}
                    </SelectItem>
                  ))
                ) : options.length === 0 ? (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    {emptyMessage}
                  </div>
                ) : (
                  options.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={String(option.value)}
                      className="truncate"
                      disabled={option.available === false}
                    >
                      {option.label}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          )}

          {description && <FormDescription>{description}</FormDescription>}
        </FormItem>
      )}
    />
  );
};
