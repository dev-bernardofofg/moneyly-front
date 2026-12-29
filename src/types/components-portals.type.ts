export type CloseGuard = () => boolean;

export interface IBaseDialogProps {
  // Sem gatilho, quem abre é o `open`; a volta do foco fica com o onCloseAutoFocus.
  trigger?: React.ReactNode;
  children: React.ReactNode;
  title: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export interface IDialogGuardContextValue {
  setGuard: (guard: CloseGuard | null) => void;
}
