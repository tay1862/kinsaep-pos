/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@kinsaep/shared-types'],
  eslint: {
    dirs: ['src'],
  },
  images: {
    remotePatterns: [],
  },
};

module.exports = nextConfig;
