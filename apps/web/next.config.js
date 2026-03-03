/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@kinsaep/shared-types'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
};

module.exports = nextConfig;
