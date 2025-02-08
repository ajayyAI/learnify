import { useAssetUrl } from '@/hooks/use-asset-url';
import MuxPlayer from '@mux/mux-player-react';
import { cn } from '@learnify/design-system/lib/utils';
import { FileText, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AssetPreviewProps } from './types';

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
  const [playerError, setPlayerError] = useState<string | null>(null);
  const hasErrored = useRef(false);

  // Reset video player when URL changes
  useEffect(() => {
    if (url && type === 'video') {
      setKey((prev) => prev + 1);
      // Reset error states when URL changes
      hasErrored.current = false;
      setPlayerError(null);
    }
  }, [url, type]);

  // Handle errors
  const handleError = useCallback(
    (e?: Error | { type?: string; message?: string }) => {
      if (!hasErrored.current && onError) {
        hasErrored.current = true;

        let errorMessage: string;

        // Handle Mux-specific errors
        if (e && 'type' in e && e.type === 'MediaError') {
          errorMessage = 'This video is still being processed. Please wait...';
        } else if (e && 'message' in e && e.message?.includes('playback-id')) {
          errorMessage =
            'This video is not ready for playback yet. Please wait...';
        } else {
          errorMessage =
            'An error occurred while loading the video. Retrying...';
        }

        setPlayerError(errorMessage);
        onError();

        // Automatically retry after 5 seconds
        setTimeout(() => {
          if (type === 'video') {
            hasErrored.current = false;
            setKey((prev) => prev + 1);
          }
        }, 5000);
      }
    },
    [onError, type]
  );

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
        'relative aspect-video w-full overflow-hidden rounded-lg bg-muted',
        className
      )}
    >
      {(isLoading || isProcessing || playerError) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/50">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <p className="px-4 text-center text-muted-foreground text-sm">
            {playerError ||
              (isProcessing ? 'Processing video...' : 'Loading...')}
          </p>
        </div>
      )}

      {playerError && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/50 p-4 text-center text-muted-foreground text-sm">
          {playerError}
        </div>
      )}

      {showMedia && type === 'image' && (
        <Image
          src={url}
          alt="Preview"
          fill
          className="object-cover"
          onError={handleError}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          priority
        />
      )}

      {showMedia && type === 'document' && (
        <div className="flex h-full w-full items-center justify-center rounded-md border bg-muted/5 transition-colors hover:bg-muted/10">
          <div className="flex items-center gap-2 p-2">
            <FileText className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-[200px] truncate text-primary text-sm hover:underline"
            >
              View Document
            </a>
          </div>
        </div>
      )}

      {showMedia && type === 'video' && (
        <MuxPlayer
          key={key}
          streamType="on-demand"
          playbackId={url}
          metadata={{
            video_title: 'Preview',
          }}
          tokens={{
            playback: tokens?.playback.token,
            thumbnail: tokens?.thumbnail.token,
          }}
          className="aspect-video w-full"
          onError={handleError}
          autoPlay={false}
          muted
          thumbnailTime={0}
          defaultHiddenCaptions
        />
      )}
    </div>
  );
}
