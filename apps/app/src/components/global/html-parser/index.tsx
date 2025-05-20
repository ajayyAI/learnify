'use client';

import { cn } from '@learnify/design-system/lib/utils';
import parse from 'html-react-parser';
import { memo, useEffect, useMemo, useState } from 'react';

type HtmlParserProps = {
  html: string;
  className?: string;
};

/**
 * Optimized HTML parser component with memoization to reduce render times
 */
export const HtmlParser = memo(function HtmlParser({
  html,
  className,
}: HtmlParserProps) {
  // Use effect to avoid hydration error with SSR html data
  const [mounted, setMounted] = useState<boolean>(false);

  // Memoize the class name to prevent recalculation on re-renders
  const containerClassName = useMemo(() => {
    return cn(
      'flex flex-col gap-y-3 text-themeTextGray',
      '[&_blockqoute]:italic',
      '[&_h1]:text-4xl [&_h2]:text-3xl [&_h3]:text-2xl',
      '[&_iframe]:aspect-video',
      className
    );
  }, [className]);

  // Memoize the parsed HTML to prevent re-parsing on each render
  const parsedHtml = useMemo(() => {
    if (!mounted) return null;
    return parse(html);
  }, [html, mounted]);

  // Only run the effect once on mount
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false); // Fixed the cleanup function
  }, []);

  return <div className={containerClassName}>{parsedHtml}</div>;
});

// Set display name for better debugging
HtmlParser.displayName = 'HtmlParser';
