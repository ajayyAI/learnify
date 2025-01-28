// next.config.js

import { withContentCollections } from '@content-collections/next';
import { env } from '@learnify/env';
import { config, withAnalyzer, withSentry } from '@learnify/next-config';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

let nextConfig: NextConfig = {
  ...config,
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
      {
        protocol: 'https',
        hostname: '*.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.mux.com',
        pathname: '/**',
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
