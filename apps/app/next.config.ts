import MillionLint from '@million/lint';
import withPlaiceholder from '@plaiceholder/next';
import { config, withAnalyzer } from '@learnify/next-config';
import { withSentry } from '@learnify/observability/next-config';
import type { NextConfig } from 'next';

let nextConfig: NextConfig = {
  ...config,
};

if (process.env.VERCEL) {
  nextConfig = withSentry(nextConfig);
}

if (process.env.ANALYZE === 'true') {
  nextConfig = withAnalyzer(nextConfig);
}

export default MillionLint.next({
  enabled: false,
  rsc: true,
})(withPlaiceholder(nextConfig));
