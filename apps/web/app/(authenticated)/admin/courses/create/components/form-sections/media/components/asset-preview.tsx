import MuxPlayer from '@mux/mux-player-react';
import { AspectRatio } from '@learnify/design-system/components/ui/aspect-ratio';
import { cn } from '@learnify/design-system/lib/utils';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef } from 'react';
import { useAssetUrl } from '../hooks/use-asset-url';
import type { AssetPreviewProps } from '../types';

export function AssetPreview({
  assetId,
  type,
  onError,
  className,
}: AssetPreviewProps) {
  const { url, isLoading, error, setError, setIsLoading } =
    useAssetUrl(assetId);
  const hasCalledError = useRef(false);

  const handleError = useCallback(() => {
    if (!hasCalledError.current) {
      hasCalledError.current = true;
      setError();
      onError?.();
    }
  }, [onError, setError]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    hasCalledError.current = false;
  }, [assetId]);

  useEffect(() => {
    if (error) {
      handleError();
    }
  }, [error, handleError]);

  if (!assetId || error) return null;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border bg-muted/20',
        !url && 'min-h-[200px]',
        className
      )}
    >
      <AspectRatio ratio={16 / 9}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
        {type === 'video' && url && (
          <MuxPlayer
            streamType="on-demand"
            playbackId={url}
            metadata={{
              video_title: 'Course Preview',
            }}
            thumbnailTime={0}
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              isLoading ? 'opacity-0' : 'opacity-100'
            )}
            onCanPlay={() => setIsLoading(false)}
            onError={handleError}
          />
        )}
        {type === 'image' && url && (
          <Image
            src={url}
            alt="Course thumbnail"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              isLoading ? 'opacity-0' : 'opacity-100'
            )}
            onLoad={() => setIsLoading(false)}
            onError={handleError}
          />
        )}
      </AspectRatio>
    </div>
  );
}
