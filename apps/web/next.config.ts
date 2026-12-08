import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@iczplay/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
