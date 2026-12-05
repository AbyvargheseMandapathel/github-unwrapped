/** @type {import('next').NextConfig} */

// Security headers, sent by the app itself so they apply on any host (Coolify, Docker, Caddy).
// The CSP is production-only: dev mode needs eval for fast refresh.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://analytics.rankbid.online https://minilytics.trendingdevtools.online", // Next.js bootstrap, theme script, Umami
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:", // GitHub avatars, sponsor logos
  "font-src 'self' data:",
  "connect-src 'self' data: blob: https://avatars.githubusercontent.com https://analytics.rankbid.online https://minilytics.trendingdevtools.online", // Umami sends page views here
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const security = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : []),
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Small self-contained server for the Docker image (set by the Dockerfile; off for local builds).
  output: process.env.NEXT_STANDALONE ? 'standalone' : undefined,
  serverExternalPackages: ['ioredis', 'postgres'],
  async headers() {
    return [{ source: '/:path*', headers: security }];
  },
};

export default nextConfig;
