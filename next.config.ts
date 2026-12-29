import type { NextConfig } from 'next';

const GOOGLE_SIGN_IN = 'https://accounts.google.com/gsi/';
const GSTATIC = 'https://www.gstatic.com';
const GOOGLE_APIS = 'https://*.googleapis.com';

const isDev = process.env.NODE_ENV === 'development';

// Sem NEXT_PUBLIC_API_URL no build o fetch ficaria bloqueado; o env.ts já derruba o app nesse caso.
const apiOrigin = process.env.NEXT_PUBLIC_API_URL
  ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
  : '';

// 'unsafe-inline' em script: o Next injeta script inline de hidratação e não usamos nonce.
// 'wasm-unsafe-eval': o react-pdf usa WebAssembly no PDF de horas extras. A falta dele só aparece
// no build, porque no dev o 'unsafe-eval' já libera WebAssembly.
// 'unsafe-eval' só no dev (React Refresh).
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${isDev ? "'unsafe-eval' " : ''}${GOOGLE_SIGN_IN}client ${GSTATIC}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE_SIGN_IN}style`,
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${GOOGLE_SIGN_IN} ${GOOGLE_APIS}`,
  `frame-src ${GOOGLE_SIGN_IN}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  // Removido o redirecionamento automático da raiz
  // Os guards cuidam do redirecionamento de forma mais inteligente
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      { source: '/login', destination: '/auth', permanent: false },
      { source: '/register', destination: '/auth?tab=register', permanent: false },
    ];
  },
};

export default nextConfig;
