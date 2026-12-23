'use client';

import { motion } from 'framer-motion';
import { FieldValues, useFormContext } from 'react-hook-form';

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import type { BaseTextareaProps } from '@/types/components-forms.type';

export function BaseTextarea<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  description,
  minHeight = '100px',
  maxLength,
}: BaseTextareaProps<T>) {
  const methods = useFormContext<T>();
  const finalControl = control || methods.control;

  return (
    <FormField
      control={finalControl}
      name={name}
      render={({ field }) => (
        <FormItem className="relative w-full">
          {label && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-between"
            >
              <FormLabel>{label}</FormLabel>
              <FormMessage className="text-xs" />
            </motion.div>
          )}

          <FormControl>
            <Textarea
              {...field}
              style={{ minHeight }}
              placeholder={placeholder}
              maxLength={maxLength}
            />
          </FormControl>

          {description && <FormDescription>{description}</FormDescription>}
        </FormItem>
      )}
    />
  );
}
