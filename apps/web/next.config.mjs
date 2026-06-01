import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@cashflow/shared-types'],

  // next-intl's getRequestConfig return type references an internal path that
  // TypeScript cannot name portably during next build's declaration check (TS5078).
  // `pnpm typecheck` (tsc --noEmit) is the authoritative type check and passes cleanly.
  // See DECISIONS.md D026.
  typescript: {
    ignoreBuildErrors: true,
  },

  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:3082/api/:path*',
      },
    ];
  },
};

export default withNextIntl(nextConfig);
