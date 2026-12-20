import type { Control, FieldValues, Path } from 'react-hook-form';
import type { MotionProps } from 'framer-motion';
import type React from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type BaseDatePickerProps<T extends FieldValues> = {
  control?: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  description?: string;
  disableFutureDates?: boolean;
  disablePastDates?: boolean;
  minDate?: Date;
  maxDate?: Date;
  fromYear?: number;
  toYear?: number;
  isDateAvailable?: (date: Date) => boolean;
  isDateDisabled?: string;
  isDisabled?: boolean;
  onValueChange?: (value: string) => void;
};

export type BaseFormProps = ComponentPropsWithoutRef<'form'> & MotionProps;

export interface IBaseInput<T extends FieldValues> extends Pick<
  ComponentPropsWithoutRef<'input'>,
  'autoComplete' | 'inputMode' | 'maxLength' | 'autoCapitalize' | 'spellCheck'
> {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  Icon?: React.ComponentType<{ className?: string }>;
  type?: string;
  description?: string | ReactNode;
  readOnly?: boolean;
  showError?: boolean;
  className?: string;
  rightElement?: ReactNode;
  isLoading?: boolean;
  autoFocus?: boolean;
  allowNegative?: boolean;
  onValueChange?: (value: string) => void;
}

export type Option = { label: string; value: string | number; available?: boolean };

export type OptionGroup = { label: string; options: Option[] };

export interface IBaseSelect<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  options?: Option[];
  optionGroups?: OptionGroup[];
  description?: string;
  disabled?: boolean;
  isLoading?: boolean;
  selectDate?: string | boolean;
  type?: 'default' | 'full-date';
  className?: string;
  emptyMessage?: string;
}

export type Shift = { date: string; start: string; end: string };

export interface BaseShiftPickerProps<T extends FieldValues> {
  control: Control<T>;
  dateName: Path<T>;
  startName: Path<T>;
  endName: Path<T>;
  label?: string;
}

export type BaseTextareaProps<T extends FieldValues> = {
  control?: Control<T>;
  name: Path<T>;
  label?: string;
  placeholder?: string;
  description?: string;
  minHeight?: string;
  maxLength?: number;
};

export interface DialogFormFooterProps {
  submitLabel: string;
  isLoading?: boolean;
  hideCancel?: boolean;
}

export interface MoneyIconProps {
  className?: string;
}

export interface WithDisplayName {
  displayName?: string;
}

export interface HarnessProps {
  defaults: Shift;
}

export interface ClockPickerProps {
  value: string;
  onChange: (value: string) => void;
}
