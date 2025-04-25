'use client';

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
}

export type VideoPlayerHandle = {
  play: () => Promise<void>;
  pause: () => void;
  setCurrentTime: (time: number) => void;
  seekTo: (time: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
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
    },
    ref
  ) {
    const playerRef = useRef<HTMLMediaElement>(null);
    const [retryCount, setRetryCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const handleError = useCallback(
      (error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'Playback failed';

        setError(message);
        setIsLoading(false);
        onError?.(new Error(message));
      },
      [onError]
    );

    const handleRetry = useCallback(() => {
      setRetryCount((prev) => prev + 1);
      setError(null);
      setIsLoading(true);
    }, []);

    useEffect(() => {
      if (autoPlay && !muted) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.warn(
          'Autoplay might be blocked by browser policy when unmuted'
        );
      }
    }, [autoPlay, muted]);

    useImperativeHandle(ref, () => ({
      play: async () => {
        try {
          await playerRef.current?.play();
        } catch (err) {
          handleError(err);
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
    }));

    if (!playbackId) {
      return <UnavailableMessage />;
    }

    return (
      <div className="relative h-full w-full overflow-hidden" style={style}>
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
        />
      </div>
    );
  }
);
