import MillionLint from '@million/lint';
import withBundleAnalyzer from '@next/bundle-analyzer';
import withPlaiceholder from '@plaiceholder/next';
import { withSentryConfig } from '@sentry/nextjs';
import type { NextConfig } from 'next';

const IGNORED_WARNING_REGEX = /@opentelemetry\/instrumentation/;

// Sentry configuration
const sentryConfig = {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
  hideSourceMaps: true,
  disableLogger: true,
  automaticVercelMonitors: true,
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
};

// Base Next.js config
let config: NextConfig = {
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  output: 'standalone',
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.r2.cloudflarestorage.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.mux.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.learnify.io',
        port: '',
        pathname: '/**',
      },
    ],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.plugins = [...config.plugins];
    }
    config.ignoreWarnings = [{ module: IGNORED_WARNING_REGEX }];
    return config;
  },
  skipTrailingSlashRedirect: true,
  // biome-ignore lint/suspicious/useAwait: no exp
  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: 'https://us-assets.i.posthog.com/static/:path*',
      },
      {
        source: '/ingest/:path*',
        destination: 'https://us.i.posthog.com/:path*',
      },
      {
        source: '/ingest/decide',
        destination: 'https://us.i.posthog.com/decide',
      },
    ];
  },
};

// Apply Sentry config in production
if (process.env.VERCEL) {
  const configWithTranspile = {
    ...config,
    transpilePackages: [
      '@t3-oss/env-nextjs',
      '@t3-oss/env-core',
      '@sentry/nextjs',
    ],
  };
  config = withSentryConfig(configWithTranspile, sentryConfig);
}

// Apply bundle analyzer in development when ANALYZE=true
if (process.env.ANALYZE === 'true') {
  config = withBundleAnalyzer()(config);
}

// Apply MillionLint and Plaiceholder
export default MillionLint.next({
  enabled: false,
  rsc: true,
})(withPlaiceholder(config));
