/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_MICROSOFT_AD_TENANT_ID: process.env.NEXT_PUBLIC_MICROSOFT_AD_TENANT_ID,
    NEXT_PUBLIC_MICROSOFT_AD_CLIENT_ID: process.env.NEXT_PUBLIC_MICROSOFT_AD_CLIENT_ID,
  },
}

export default nextConfig
