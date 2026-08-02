import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  transpilePackages: ['@bug-hunt/ui', '@bug-hunt/api-client', '@bug-hunt/contracts'],
};

export default nextConfig;
