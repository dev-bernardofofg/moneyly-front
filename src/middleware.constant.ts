// Fora desta lista tudo exige sessão: página nova nasce privada.
export const PUBLIC_PATHS = [
  '/auth',
  '/_next',
  '/manifest.json',
  '/sw.js',
  '/firebase-messaging-sw.js',
  '/browserconfig.xml',
  '/fonts',
  '/icons',
] as const;
