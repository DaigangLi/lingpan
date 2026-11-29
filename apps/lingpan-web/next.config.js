/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@lingpan/schema'],
  async rewrites() {
    return [
      {
        source: '/api/control/:path*',
        destination: 'http://localhost:8000/api/v1/:path*',
      },
      {
        source: '/api/runtime/:path*',
        destination: 'http://localhost:8001/api/v1/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
