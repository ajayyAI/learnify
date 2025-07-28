'use client';

import { useScreenfull } from '@/hooks/fullscreen';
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
import { SmartResumeOverlay } from './smart-resume-overlay';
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
  /** Show smart resume overlay */
  showSmartResume?: boolean;
  /** Handler for smart resume action */
  onSmartResume?: () => void;
  /** Handler for restart video action */
  onRestartVideo?: () => void;
}

/**
 * Interface for keyboard shortcuts configuration
 */
interface KeyboardShortcuts {
  [key: string]: () => void;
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
      showSmartResume = false,
      onSmartResume,
      onRestartVideo,
    },
    ref
  ) {
    const playerRef = useRef<
      HTMLMediaElement & { requestFullscreen?: () => Promise<void> }
    >(null);
    // Track player state for keyboard shortcuts
    const playerStateRef = useRef<{ isPlaying: boolean }>({ isPlaying: false });
    const [retryCount, setRetryCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Use the existing useScreenfull hook directly for better browser compatibility
    const {
      elementRef: containerRef,
      isFullscreen: fullscreenState,
      toggleFullscreen,
      enterFullscreen,
      exitFullscreen,
      fullscreenSupported,
    } = useScreenfull({
      onFullscreenChange,
      onError: (error) => {
        // Silently handle fullscreen errors without disrupting user experience
        // We could log this to an error tracking service in production
        if (onError) {
          // Forward to the component's error handler if provided
          onError(
            error instanceof Error ? error : new Error('Fullscreen error')
          );
        }
      },
    });

    // Sync external fullscreen state with hook state if provided
    useEffect(() => {
      if (
        isFullscreen !== undefined &&
        isFullscreen !== fullscreenState &&
        fullscreenSupported
      ) {
        // Add a small delay to prevent rapid state changes
        const timer = setTimeout(() => {
          if (isFullscreen) {
            enterFullscreen().catch(() => {
              // Silent error handling
            });
          } else if (fullscreenState) {
            exitFullscreen().catch(() => {
              // Silent error handling
            });
          }
        }, 50);

        return () => clearTimeout(timer);
      }
    }, [
      isFullscreen,
      fullscreenState,
      enterFullscreen,
      exitFullscreen,
      fullscreenSupported,
    ]);

    const handleRetry = useCallback(() => {
      setError(null);
      setIsLoading(true);
      setRetryCount((prev) => prev + 1);
    }, []);

    const handleError = useCallback(
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
      (error: unknown) => {
        // Handle HLS-specific errors more gracefully
        let message = 'Failed to load video';
        let shouldRetry = false;

        if (error instanceof Error) {
          message = error.message;

          // Check for recoverable HLS errors
          if (
            error.message.includes('getErrorFromHlsErrorData') ||
            error.message.includes('BUFFER_STALLED') ||
            error.message.includes('NETWORK_ERROR')
          ) {
            shouldRetry = retryCount < 3;
            message = shouldRetry
              ? 'Connection issue, retrying...'
              : 'Video temporarily unavailable';
          }
        } else if (typeof error === 'string') {
          message = error;
        }

        // Auto-retry for certain errors
        if (shouldRetry) {
          setTimeout(
            () => {
              handleRetry();
            },
            1000 * (retryCount + 1)
          ); // Exponential backoff
          return;
        }

        setError(message);
        setIsLoading(false);

        if (onError) {
          onError(
            error instanceof Error ? error : new Error('Video player error')
          );
        }
      },
      [onError, retryCount, handleRetry]
    );

    // Handle autoplay issues
    useEffect(() => {
      if (!autoPlay || muted) return;

      // Using console.warn is acceptable for autoplay warnings
      // biome-ignore lint/suspicious/noConsole: Warning about autoplay policy
      console.warn('Autoplay might be blocked by browser policy when unmuted');
    }, [autoPlay, muted]);

    // Track player state for keyboard shortcuts
    useEffect(() => {
      const player = playerRef.current;
      if (!player) return;

      // Update player state on play/pause events
      const handlePlay = () => {
        playerStateRef.current.isPlaying = true;
        onPlay?.();
      };

      const handlePause = () => {
        playerStateRef.current.isPlaying = false;
        onPause?.();
      };

      // Add event listeners to track player state
      player.addEventListener('play', handlePlay);
      player.addEventListener('pause', handlePause);

      // Initialize state based on autoplay
      playerStateRef.current.isPlaying = !player.paused;

      return () => {
        player.removeEventListener('play', handlePlay);
        player.removeEventListener('pause', handlePause);
      };
    }, [onPlay, onPause]);

    // Handle keyboard shortcuts
    useEffect(() => {
      const togglePlayPause = () => {
        const player = playerRef.current;
        if (!player) return;

        if (player.paused) {
          player.play().catch(() => {
            // Silent catch for autoplay restrictions
          });
        } else {
          player.pause();
        }
      };

      const shortcuts: KeyboardShortcuts = {
        ' ': togglePlayPause,
        k: togglePlayPause,
        f: () => {
          // F - toggle fullscreen
          // Prevent focus issues by removing focus from any element first
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          toggleFullscreen();
        },
        j: () => {
          // J - rewind 10 seconds
          if (playerRef.current) {
            playerRef.current.currentTime = Math.max(
              0,
              playerRef.current.currentTime - 10
            );
          }
        },
        l: () => {
          // L - forward 10 seconds
          if (playerRef.current) {
            playerRef.current.currentTime = Math.min(
              playerRef.current.duration,
              playerRef.current.currentTime + 10
            );
          }
        },
        m: () => {
          // M - toggle mute
          if (playerRef.current) {
            playerRef.current.muted = !playerRef.current.muted;
          }
        },
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        // Only handle if not typing in an input field
        if (
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(
            document.activeElement?.tagName || ''
          )
        ) {
          return;
        }

        // Get the key and handle it
        const key = e.key.toLowerCase();
        if (shortcuts[key]) {
          e.preventDefault();

          // Prevent focus issues by executing shortcut in next tick
          setTimeout(() => {
            shortcuts[key]();
          }, 0);
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [toggleFullscreen]);

    useImperativeHandle(ref, () => ({
      play: async () => {
        try {
          await playerRef.current?.play();
          playerStateRef.current.isPlaying = true;
        } catch (error) {
          handleError(error);
        }
      },
      pause: () => {
        playerRef.current?.pause();
        playerStateRef.current.isPlaying = false;
      },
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
      // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
      <div
        ref={containerRef}
        className="group relative h-full w-full overflow-hidden rounded-lg bg-gradient-to-br from-[#9e74fb] to-[#623de2] focus-visible:outline-none"
        style={style}
        tabIndex={-1} /* Make container focusable but not in tab order */
        onFocus={(e) =>
          e.currentTarget.blur()
        } /* Prevent focus from sticking */
      >
        {isLoading && <LoaderOverlay />}
        {error && <ErrorOverlay error={error} onRetry={handleRetry} />}

        {/* Smart Resume Overlay */}
        {showSmartResume && !error && !isLoading && (
          <SmartResumeOverlay
            startTime={startTime}
            duration={playerRef.current?.duration || 0}
            onResume={
              onSmartResume ||
              (() => {
                // Default resume action - just hide overlay
                setIsLoading(false);
              })
            }
            onRestart={
              onRestartVideo ||
              (() => {
                // Default restart action - reset to beginning
                if (playerRef.current) {
                  playerRef.current.currentTime = 0;
                }
              })
            }
          />
        )}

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
          onPlay={() => {
            onPlay?.();
          }}
          onPause={() => {
            onPause?.();
          }}
          className="h-full w-full rounded-lg"
          streamType="on-demand"
          aria-label={`Video player for ${title}`}
          onLoadedData={() => {
            setIsLoading(false);
            setError(null); // Clear any previous errors on successful load
          }}
          onLoadStart={() => {
            setIsLoading(true);
            setError(null);
          }}
          onWaiting={() => {
            // Handle buffering state
            setIsLoading(true);
          }}
          onCanPlay={() => {
            // Video is ready to play
            setIsLoading(false);
          }}
          defaultHiddenCaptions={true}
          // Add additional props for better error recovery
          preload="metadata"
          crossOrigin="anonymous"
          // Apply Learnify brand colors to player controls
          style={
            {
              '--media-accent-color': '#9e74fb',
              '--media-control-background': 'rgba(98, 61, 226, 0.8)',
              '--media-control-hover-background': 'rgba(158, 116, 251, 0.9)',
              '--media-preview-background': 'rgba(98, 61, 226, 0.95)',
              '--media-loading-indicator-color': '#9e74fb',
            } as CSSProperties
          }
        />
      </div>
    );
  }
);
