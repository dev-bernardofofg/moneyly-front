export type CloseGuard = () => boolean;

export interface BaseDialogProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  title: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export interface DialogGuardContextValue {
  setGuard: (guard: CloseGuard | null) => void;
}
