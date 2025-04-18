import { generatePlaceholder } from '@/lib/generate-placeholder';
import { cn } from '@learnify/design-system/lib/utils';
import Image, { type ImageProps } from 'next/image';
import type { JSX } from 'react';

interface ProgressiveImageProps
  extends Omit<ImageProps, 'src' | 'alt' | 'placeholder' | 'blurDataURL'> {
  src: string;
  alt: string;
  containerClassName?: string;
  fillContainer?: boolean;
}

export default async function ProgressiveImage({
  src,
  alt,
  width,
  height,
  containerClassName,
  fillContainer = false,
  className,
  ...rest
}: ProgressiveImageProps): Promise<JSX.Element> {
  try {
    const { base64, img } = await generatePlaceholder(src);

    if (fillContainer) {
      return (
        <div className={cn('relative h-full w-full', containerClassName)}>
          <Image
            src={src}
            alt={alt}
            fill
            sizes={rest.sizes || '100vw'}
            placeholder="blur"
            blurDataURL={base64}
            className={cn('object-cover', className)}
            {...rest}
          />
        </div>
      );
    }

    return (
      <Image
        src={src}
        alt={alt}
        width={width || img.width}
        height={height || img.height}
        placeholder="blur"
        blurDataURL={base64}
        className={className}
        {...rest}
      />
    );
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error(`Failed to load image: ${src}`, error);

    if (fillContainer) {
      return (
        <div className={cn('relative h-full w-full', containerClassName)}>
          <Image
            src={src}
            alt={alt}
            fill
            sizes={rest.sizes || '100vw'}
            className={cn('object-cover', className)}
            {...rest}
          />
        </div>
      );
    }

    return (
      <Image
        src={src}
        alt={alt}
        width={width || 1000}
        height={height || 1000}
        className={className}
        {...rest}
      />
    );
  }
}
