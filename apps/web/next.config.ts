// next.config.js

import { withContentCollections } from '@content-collections/next';
import { env } from '@learnify/env';
import { config, withAnalyzer, withSentry } from '@learnify/next-config';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-inline' *.trusted.cdn www.googletagmanager.com va.vercel-scripts.com${
        isDev ? " 'unsafe-eval'" : ''
      };
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self';
      connect-src 'self' *.trusted.api www.google-analytics.com va.vercel-scripts.com${isDev ? ' http://localhost:3001 ws://localhost:3001' : ''};
      frame-src 'self';
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      ${isDev ? '' : 'upgrade-insecure-requests;'}
    `
      .replace(/\n/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim(),
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block',
  },
];

let nextConfig: NextConfig = {
  ...config,
  headers: async () => [
    {
      source: '/:path*',
      headers: securityHeaders,
    },
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/a/**',
      },
      {
        protocol: 'https',
        hostname: 'dqsd3q5beulcz.cloudfront.net',
        pathname: '/image/**',
      },
    ],
  },
};

if (!isDev) {
  nextConfig.redirects = async () => [
    {
      source: '/legal',
      destination: '/legal/privacy',
      statusCode: 301,
    },
  ];
}

if (env.VERCEL) {
  nextConfig = withSentry(nextConfig);
}

if (env.ANALYZE === 'true') {
  nextConfig = withAnalyzer(nextConfig);
}

export default withContentCollections(nextConfig);
