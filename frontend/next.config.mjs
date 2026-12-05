/** @type {import('next').NextConfig} */
const careBackend = (process.env.CARE_API_URL || '').trim().replace(/\/+$/, '');
const config = {
  devIndicators: false,
  env: { NEXT_PUBLIC_CARE_API_URL: process.env.NEXT_PUBLIC_CARE_API_URL || (careBackend ? '/care-api' : '') },
  async rewrites() {
    return careBackend ? [{ source: '/care-api/:path*', destination: `${careBackend}/:path*` }] : [];
  },
};
export default config;
