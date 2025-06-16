'use client';

import { cn } from '@/lib/utils';
import Image, { type ImageProps } from 'next/image';
import { type JSX, useState } from 'react';

interface ProgressiveImageClientProps extends Omit<ImageProps, 'src' | 'alt'> {
  src: string;
  alt: string;
  containerClassName?: string;
  fillContainer?: boolean;
}

export default function ProgressiveImageClient({
  src,
  alt,
  width,
  height,
  containerClassName,
  fillContainer = false,
  className,
  ...rest
}: ProgressiveImageClientProps): JSX.Element {
  const [isLoading, setIsLoading] = useState(true);

  if (fillContainer) {
    return (
      <div className={cn('relative h-full w-full', containerClassName)}>
        <div
          className={cn(
            'absolute inset-0 bg-gray-200 transition-opacity duration-500',
            isLoading ? 'opacity-100' : 'opacity-0'
          )}
        />
        <Image
          src={src}
          alt={alt}
          fill
          sizes={rest.sizes || '100vw'}
          className={cn(
            'object-cover transition-opacity duration-500',
            isLoading ? 'opacity-0' : 'opacity-100',
            className
          )}
          onLoadingComplete={() => setIsLoading(false)}
          {...rest}
        />
      </div>
    );
  }

  return (
    <div className={cn('relative', containerClassName)}>
      <div
        className={cn(
          'absolute inset-0 bg-gray-200 transition-opacity duration-500',
          isLoading ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          width: width || '100%',
          height: height || '100%',
        }}
      />
      <Image
        src={src}
        alt={alt}
        width={width || 800}
        height={height || 600}
        className={cn(
          'transition-opacity duration-500',
          isLoading ? 'opacity-0' : 'opacity-100',
          className
        )}
        onLoadingComplete={() => setIsLoading(false)}
        {...rest}
      />
    </div>
  );
}
