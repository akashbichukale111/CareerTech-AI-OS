/** @type {import('next').NextConfig} */
const backendOrigin =
  process.env.BACKEND_API_ORIGIN ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'https://backend-rho-inky-39.vercel.app';

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendOrigin.replace(/\/+$/, '')}/api/v1/:path*`,
      },
    ];
  },
};
export default nextConfig;
