import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Removido o redirecionamento automático da raiz
  // Os guards cuidam do redirecionamento de forma mais inteligente
  async redirects() {
    return [
      { source: '/login', destination: '/auth', permanent: false },
      { source: '/register', destination: '/auth?tab=register', permanent: false },
    ];
  },
};

export default nextConfig;
