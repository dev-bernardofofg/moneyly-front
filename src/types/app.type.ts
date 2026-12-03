export type Rgb = [number, number, number];

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface RootLayoutProps {
  children: React.ReactNode;
}
