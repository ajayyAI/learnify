'use client';

import { cn } from '@learnify/design-system/lib/utils';
import parse from 'html-react-parser';
import { useEffect, useState } from 'react';

type HtmlParserProps = {
  html: string;
  className?: string;
};

export const HtmlParser = ({ html, className }: HtmlParserProps) => {
  //use effect to avoid hydragtion error with ssr html data
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(true);
  }, []);

  return (
    <div
      className={cn(
        'flex flex-col gap-y-3 text-themeTextGray',
        '[&_blockqoute]:italic',
        '[&_h1]:text-4xl [&_h2]:text-3xl [&_h3]:text-2xl',
        '[&_iframe]:aspect-video',
        className
      )}
    >
      {mounted && parse(html)}
    </div>
  );
};
