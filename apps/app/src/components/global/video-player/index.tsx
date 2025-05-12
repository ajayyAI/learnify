'use client';

import { useScreenfull } from '@/hooks/fullscreen';
import { useLectureStore } from '@/store/lecture';
import MuxPlayer from '@mux/mux-player-react';
import {
  type CSSProperties,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ErrorOverlay } from './error-overlay';
import { LoaderOverlay } from './loader-overlay';
import { UnavailableMessage } from './unavailable-message';

export interface VideoPlayerProps {
  playbackId?: string;
  title: string;
  playbackToken?: string;
  thumbnailToken?: string;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
  poster?: string;
  startTime?: number;
  style?: CSSProperties;
  onProgress?: (currentTime: number) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onError?: (error: Error) => void;
  isFullscreen?: boolean;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

export type VideoPlayerHandle = {
  play: () => Promise<void>;
  pause: () => void;
  setCurrentTime: (time: number) => void;
  seekTo: (time: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  toggleFullscreen: () => void;
};

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  function VideoPlayer(
    {
      playbackId,
      title,
      playbackToken,
      thumbnailToken,
      autoPlay = false,
      loop = false,
      muted = false,
      poster,
      startTime = 0,
      style,
      onProgress,
      onTimeUpdate,
      onEnded,
      onPlay,
      onPause,
      onError,
      isFullscreen,
      onFullscreenChange,
    },
    ref
  ) {
    const playerRef = useRef<
      HTMLMediaElement & { requestFullscreen?: () => Promise<void> }
    >(null);
    const [retryCount, setRetryCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Use Zustand store for fullscreen state
    const { setFullscreen: storeSetFullscreen } = useLectureStore();

    // Use screenfull hook for native fullscreen handling
    const {
      elementRef: containerRef,
      isFullscreen: nativeFullscreen,
      toggleFullscreen: nativeToggleFullscreen,
      exitFullscreen,
      fullscreenSupported,
    } = useScreenfull({
      onFullscreenChange: (fullscreenState) => {
        // Sync with store or props
        if (onFullscreenChange) {
          onFullscreenChange(fullscreenState);
        } else {
          storeSetFullscreen(fullscreenState);
        }
      },
      onError: (_error) => {
        // Silent error handling - we don't want to disrupt the user experience
        // with fullscreen errors, but we might want to log them in production
      },
    });

    // Use either prop-based or native fullscreen state
    const isFullscreenActive =
      isFullscreen !== undefined ? isFullscreen : nativeFullscreen;

    // Toggle fullscreen using screenfull
    const toggleFullscreen = useCallback(async () => {
      if (fullscreenSupported) {
        try {
          // Use await to ensure the promise resolves
          await nativeToggleFullscreen();
        } catch (_error) {
          // If native fullscreen fails, fall back to our custom implementation
          if (onFullscreenChange) {
            onFullscreenChange(!isFullscreenActive);
          } else {
            storeSetFullscreen(!isFullscreenActive);
          }
        }
      } else if (onFullscreenChange) {
        // Fallback for unsupported browsers
        onFullscreenChange(!isFullscreenActive);
      } else {
        // Last resort fallback to store
        storeSetFullscreen(!isFullscreenActive);
      }
    }, [
      fullscreenSupported,
      nativeToggleFullscreen,
      isFullscreenActive,
      onFullscreenChange,
      storeSetFullscreen,
    ]);

    // Sync external fullscreen state with native state
    useEffect(() => {
      if (
        isFullscreen !== undefined &&
        isFullscreen !== nativeFullscreen &&
        fullscreenSupported
      ) {
        if (isFullscreen) {
          // Use enterFullscreen directly instead of toggle
          nativeToggleFullscreen().catch(() => {
            // If native fullscreen fails, at least ensure our state is consistent
            if (onFullscreenChange) {
              onFullscreenChange(false);
            } else {
              storeSetFullscreen(false);
            }
          });
        } else if (!isFullscreen && nativeFullscreen) {
          exitFullscreen().catch(() => {
            // If exiting fails, ensure our state is consistent
            if (onFullscreenChange) {
              onFullscreenChange(true);
            } else {
              storeSetFullscreen(true);
            }
          });
        }
      }
    }, [
      isFullscreen,
      nativeFullscreen,
      nativeToggleFullscreen,
      exitFullscreen,
      fullscreenSupported,
      onFullscreenChange,
      storeSetFullscreen,
    ]);

    const handleError = useCallback(
      (error: unknown) => {
        const message =
          error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : 'Failed to load video';

        setError(message);
        setIsLoading(false);

        if (onError) {
          onError(
            error instanceof Error ? error : new Error('Video player error')
          );
        }
      },
      [onError]
    );

    const handleRetry = useCallback(() => {
      setError(null);
      setIsLoading(true);
      setRetryCount((prev) => prev + 1);
    }, []);

    // Handle autoplay issues
    useEffect(() => {
      if (!autoPlay || muted) return;

      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn('Autoplay might be blocked by browser policy when unmuted');
    }, [autoPlay, muted]);

    useImperativeHandle(ref, () => ({
      play: async () => {
        try {
          await playerRef.current?.play();
        } catch (error) {
          handleError(error);
        }
      },
      pause: () => playerRef.current?.pause(),
      setCurrentTime: (time: number) => {
        if (playerRef.current) {
          playerRef.current.currentTime = time;
        }
      },
      seekTo: (time: number) => {
        if (playerRef.current) {
          playerRef.current.currentTime = time;
        }
      },
      getCurrentTime: () => playerRef.current?.currentTime ?? 0,
      getDuration: () => playerRef.current?.duration ?? 0,
      toggleFullscreen,
    }));

    if (!playbackId) {
      return <UnavailableMessage />;
    }

    return (
      <div
        ref={containerRef}
        className="group relative h-full w-full overflow-hidden"
        style={style}
      >
        {isLoading && <LoaderOverlay />}
        {error && <ErrorOverlay error={error} onRetry={handleRetry} />}

        <MuxPlayer
          key={`${playbackId}-${retryCount}`}
          // biome-ignore lint/suspicious/noExplicitAny: <explanation>
          ref={playerRef as any}
          playbackId={playbackId}
          tokens={{ playback: playbackToken, thumbnail: thumbnailToken }}
          metadata={{ video_id: playbackId, video_title: title }}
          autoPlay={autoPlay}
          loop={loop}
          muted={muted}
          poster={poster}
          startTime={startTime}
          onError={handleError}
          onTimeUpdate={() => {
            const currentTime = playerRef.current?.currentTime ?? 0;
            const duration = playerRef.current?.duration ?? 0;
            onProgress?.(currentTime);
            onTimeUpdate?.(currentTime, duration);
          }}
          onEnded={onEnded}
          onPlay={onPlay}
          onPause={onPause}
          className="h-full w-full"
          streamType="on-demand"
          aria-label={`Video player for ${title}`}
          onLoadedData={() => setIsLoading(false)}
          defaultHiddenCaptions={true}
        />
      </div>
    );
  }
);
