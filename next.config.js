/** @type {import('next').NextConfig} */
const nextConfig = {
  // Performance optimizations
  poweredByHeader: false,
  
  // Compression and optimization
  compress: true,
  
  // Build optimizations
  swcMinify: true,
  
  // Bundle analyzer setup (optional)
  ...(process.env.ANALYZE === 'true' && {
    webpack: (config, { isServer }) => {
      if (!isServer) {
        const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer')
        config.plugins.push(
          new BundleAnalyzerPlugin({
            analyzerMode: 'static',
            openAnalyzer: false,
            reportFilename: './analyze/client.html'
          })
        )
      }
      return config
    }
  }),

  // Experimental features for performance
  experimental: {
    // Enable modern build optimizations
    optimizePackageImports: ['lucide-react'],
    
    // Enable partial prerendering if needed
    // ppr: true,
  },

  // Configure headers for better caching
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=10, stale-while-revalidate=59'
          }
        ]
      }
    ]
  },

  // Configure rewrites or redirects if needed
  async rewrites() {
    return []
  },

  // Environment variables
  env: {
    // Performance monitoring flags
    PERFORMANCE_MONITORING: process.env.NODE_ENV === 'development' ? 'true' : 'false',
    MAX_PAGE_SIZE: '50',
    DEFAULT_PAGE_SIZE: '10'
  },

  // Configure build output
  output: 'standalone',

  // Configure image optimization if using Next/Image
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
  },

  // Configure compiler options
  compiler: {
    // Remove console logs in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn']
    } : false,
  }
}

module.exports = nextConfig