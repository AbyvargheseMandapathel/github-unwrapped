/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Small self-contained server for the Docker image (set by the Dockerfile; off for local builds).
  output: process.env.NEXT_STANDALONE ? 'standalone' : undefined,
  serverExternalPackages: ['ioredis', 'postgres'],
};

export default nextConfig;
