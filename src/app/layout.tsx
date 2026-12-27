import '@/lib/env';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';
import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { OfflineIndicator } from '@/components/elements/pwa/offline-indicator';
import { ServiceWorkerRegister } from '@/components/elements/pwa/service-worker-register';
import { Contexts } from '@/contexts';
import type { IRootLayoutProps } from '@/types/app.type';

import './globals.css';

// Fonte variável (400–700) hospedada aqui: next/font/google baixa no build e falha de forma intermitente no CI.
// Só o subset latin, o mesmo que o app já usava; cobre todos os acentos do português.
const OutfitFont = localFont({
  src: './fonts/outfit-latin-variable.woff2',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Moneyly — salário sob controle',
  description:
    'Descubra quanto pode gastar até o próximo pagamento, considerando contas, metas e renda variável.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Moneyly',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#0B0B0B',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<IRootLayoutProps>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <meta name="application-name" content="Moneyly" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Moneyly" />
        <meta
          name="description"
          content="Descubra quanto pode gastar até o próximo pagamento, considerando contas, metas e renda variável."
        />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        <meta name="msapplication-TileColor" content="#0B0B0B" />
        <meta name="msapplication-tap-highlight" content="no" />
        <meta name="theme-color" content="#0B0B0B" />

        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icon-192x192.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="mask-icon" href="/icon-192x192.png" color="#0B0B0B" />
        <link rel="shortcut icon" href="/icon-192x192.png" />
      </head>
      <body
        className={cn('antialiased bg-background text-foreground', OutfitFont.className)}
        suppressHydrationWarning
      >
        <Contexts>
          <ServiceWorkerRegister />
          <OfflineIndicator />
          {children}
          <Toaster position="bottom-center" closeButton />
          <Analytics />
        </Contexts>
      </body>
    </html>
  );
}
