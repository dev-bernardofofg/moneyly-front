export type Rgb = [number, number, number];

export interface ICompiledRule {
  selector: string;
  atRules: string[];
  declarations: Record<string, string>;
}

export interface IGlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface IRootLayoutProps {
  children: React.ReactNode;
}
