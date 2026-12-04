/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['ioredis', 'postgres'],
};

export default nextConfig;
