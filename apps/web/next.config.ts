import MillionLint from '@million/lint';
import { withContentCollections } from '@content-collections/next';
import { config, withAnalyzer, withSentry } from '@learnify/next-config';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

let nextConfig: NextConfig = {
  ...config,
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

if (process.env.VERCEL) {
  nextConfig = withSentry(nextConfig);
}

if (process.env.ANALYZE === 'true') {
  nextConfig = withAnalyzer(nextConfig);
}

export default MillionLint.next({ rsc: true })(
  withContentCollections(nextConfig)
);
