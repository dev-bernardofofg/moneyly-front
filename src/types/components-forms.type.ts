import type { TransactionCategory } from '@/api/generated/types/TransactionCategory';
import type { Control, FieldValues, Path } from 'react-hook-form';
import type { MotionProps } from 'motion/react';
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

export interface IBaseShiftPickerProps<T extends FieldValues> {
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

export interface ITagsFieldProps {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  // Texto ainda não adicionado: fica com quem usa, que decide o destino dele ao fechar.
  text: string;
  onTextChange: (text: string) => void;
}

export interface ITagsFieldFixtureProps {
  initial: string[];
}

export interface IDialogFormFooterProps {
  submitLabel: string;
  isLoading?: boolean;
  hideCancel?: boolean;
}

export interface IMoneyIconProps {
  className?: string;
}

export interface IWithDisplayName {
  displayName?: string;
}

export interface IHarnessProps {
  defaults: Shift;
}

export interface IClockPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export interface IFieldErrorsHarnessProps {
  invalid: boolean;
}

export interface ICategoryMenuProps {
  label: string;
  name: string;
  value?: string;
  categories: TransactionCategory[];
  // Sem escolha ainda: o nome é um convite, não uma categoria.
  isUnset?: boolean;
  busy?: boolean;
  disabled?: boolean;
  className?: string;
  triggerRef?: React.Ref<HTMLButtonElement>;
  // Itens depois da lista.
  children?: ReactNode;
  onChoose: (categoryId: string) => void;
}
