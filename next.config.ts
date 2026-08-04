import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  /* config options here */

  // Image optimization settings
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Local /public images, plus the two external hosts actually used
    // throughout the app: Unsplash stock photos and Supabase Storage
    // (admin-uploaded item/package images).
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'eecgrvjagrsgaielvggj.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    // Disable unoptimized for better performance with local images
    unoptimized: false,
  },

  // Compression for faster loading
  compress: true,

  // Disable x-powered-by header for security
  poweredByHeader: false,

  // Enable React strict mode for better development
  reactStrictMode: true,

  // Production browser source maps (disable for better performance)
  productionBrowserSourceMaps: false,

  // Optimize package imports
  transpilePackages: ['framer-motion', 'lucide-react'],

  // Headers for caching and security
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/fonts/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ]
  },

  // Experimental features for better performance
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },

  // Static page generation settings
  staticPageGenerationTimeout: 120,

  // Enable trailing slashes (optional - set to false for cleaner URLs)
  trailingSlash: false,

  // Turbopack configuration for Next.js 16 (replaces webpack)
  turbopack: {
    // Turbopack optimizations - equivalent to the webpack config above
    resolveAlias: {
      // Add any aliases here if needed
    },
  },
}

export default nextConfig
