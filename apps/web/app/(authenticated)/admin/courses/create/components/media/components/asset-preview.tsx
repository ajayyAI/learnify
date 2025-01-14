import MuxPlayer from '@mux/mux-player-react';
import { cn } from '@learnify/design-system/lib/utils';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAssetUrl } from '../hooks/use-asset-url';
import type { AssetPreviewProps } from '../types';

export function AssetPreview({
  assetId,
  type,
  onError,
  className,
}: AssetPreviewProps) {
  const { url, isLoading, error, isProcessing, tokens } = useAssetUrl(
    assetId,
    type
  );
  const [key, setKey] = useState(0);
  const hasErrored = useRef(false);

  // Reset video player when URL changes
  useEffect(() => {
    if (url && type === 'video') {
      setKey((prev) => prev + 1);
      // Reset error state when URL changes
      hasErrored.current = false;
    }
  }, [url, type]);

  // Handle errors
  const handleError = useCallback(() => {
    // Only call onError once per error instance
    if (!hasErrored.current && onError) {
      hasErrored.current = true;
      onError();
    }
  }, [onError]);

  useEffect(() => {
    if (error) {
      handleError();
    }
  }, [error, handleError]);

  if (!assetId || error) return null;

  // Don't render media elements until we have a valid URL
  const showMedia = !isLoading && !isProcessing && url;

  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg bg-muted/20',
        className
      )}
    >
      {showMedia && type === 'video' && (
        <MuxPlayer
          key={key}
          streamType="on-demand"
          playbackId={url}
          metadata={{
            video_title: 'Course Preview',
            player_name: 'Course Preview Player',
          }}
          thumbnailTime={1}
          className="h-full w-full"
          placeholder="Course Preview"
          tokens={{
            playback: tokens?.playback.token,
            thumbnail: tokens?.thumbnail.token,
          }}
          onError={onError}
        />
      )}

      {showMedia && type === 'image' && url && (
        <Image
          src={url}
          alt="Course thumbnail"
          className="object-cover"
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          priority
          onError={handleError}
        />
      )}

      {(isLoading || isProcessing) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-muted/20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          {isProcessing && type === 'video' && (
            <p className="text-center text-muted-foreground text-sm">
              Processing video... This may take a few minutes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
