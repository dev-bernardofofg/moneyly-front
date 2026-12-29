import type { Company } from '@/api/generated/types/Company';
import type { PaginationType } from '@/types/pagination.type';
import type { DefaultValues, FieldValues, Path } from 'react-hook-form';
import type { ZodType, ZodTypeDef } from 'zod';

export interface IUseDisclosureReturn {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
}

export interface IUsePaginationProps {
  initialPage?: number;
  initialLimit?: number;
  maxLimit?: number;
  serverPagination?: Partial<PaginationType>; // Paginação que vem da API
}

export type PushStatus =
  | 'checking' // ainda verificando suporte/permissão
  | 'unavailable' // sem envs do Firebase ou browser sem suporte
  | 'default' // suportado, permissão ainda não pedida
  | 'granted'
  | 'denied';

export type PushAction = 'enable' | 'disable';

export interface IPushNotifications {
  status: PushStatus;
  pending: PushAction | null;
  isLoading: boolean;
  // Registro silencioso em andamento, num aparelho ainda sem FID guardado.
  isSyncing: boolean;
  isEnabled: boolean;
  isConfigured: boolean;
  enable: () => Promise<void>;
  disable: () => Promise<void>;
}

export interface IUseUpsertDialogOptions<TForm extends FieldValues> {
  schema: ZodType<TForm>;
  defaultValues: DefaultValues<TForm>;
  /** Query keys invalidados após sucesso (create e update). */
  invalidateKeys: readonly (readonly unknown[])[];
  /** Campos do form que recebem erro de API (setFormFieldErrors). */
  errorFields: Path<TForm>[];
  successMessage: { create: string; update: string };
  /** Fora de dialog próprio (ex.: wizard): chamado no lugar de fechar o dialog. */
  onSaved?: () => void;
}

export interface IZodDefWithTypeName extends ZodTypeDef {
  typeName: string;
}

export interface IAccountLabelSource {
  name: string;
  type: string;
}

// Opções que os testes capturam dos hooks de mutação gerados.
export interface IMutationHookMockOptions {
  mutation: {
    onSuccess: (response: unknown) => void;
    onError: (error: unknown) => void;
  };
}

export interface IIdempotencyKeyState {
  key: string;
  signature: string;
}

export interface IUseIdempotencyKeyReturn {
  keyFor: (payload: unknown) => string;
  renew: () => void;
}

export interface IElementSize {
  width: number;
  height: number;
}

export interface IUpsertDialogTestValues {
  date: string;
}

export interface IPushConsumerTestProps {
  name: string;
}

export interface IFileDropOptions {
  // false = o arquivo solto não é entregue, mas o navegador continua sem abri-lo.
  enabled: boolean;
  onFiles: (files: File[]) => void;
}

export interface IFocusHandOff {
  choose: (action: () => void) => void;
  handleCloseFocus: (event: Event) => void;
}

export interface IUseCompaniesReturn {
  // null = a lista não respondeu: não é o mesmo que não ter empresa.
  companies: Company[] | null;
  isLoading: boolean;
  hasError: boolean;
  isRetrying: boolean;
  retry: () => void;
}
