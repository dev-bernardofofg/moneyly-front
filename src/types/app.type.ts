export type Rgb = [number, number, number];

export interface CompiledRule {
  selector: string;
  atRules: string[];
  declarations: Record<string, string>;
}

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface RootLayoutProps {
  children: React.ReactNode;
}
