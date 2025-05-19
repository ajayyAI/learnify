import type { VideoPlayerHandle } from '@/components/global/video-player';

/**
 * Bridge interface that allows VideoPlayerHandle to be used with HTMLMediaElement
 * This provides type safety when passing player references between components
 */
export interface MediaPlayerBridge extends HTMLMediaElement {
  // Include VideoPlayerHandle methods that might be accessed
  play: () => Promise<void>;
  pause: () => void;
  setCurrentTime?: (time: number) => void;
  seekTo?: (time: number) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  toggleFullscreen?: () => void;
}

/**
 * Type guard to check if a player is a VideoPlayerHandle
 */
export function isVideoPlayerHandle(
  player: unknown
): player is VideoPlayerHandle {
  if (!player) return false;

  // Use type assertion after checking object exists
  const p = player as Record<string, unknown>;

  return (
    typeof p.play === 'function' &&
    typeof p.pause === 'function' &&
    typeof p.getCurrentTime === 'function'
  );
}

/**
 * Convert a VideoPlayerHandle to a MediaPlayerBridge
 * This allows us to use VideoPlayerHandle with functions expecting HTMLMediaElement
 */
export function createMediaBridge(
  player: VideoPlayerHandle | null
): MediaPlayerBridge | null {
  if (!player) return null;

  // Create a proxy that forwards properties and methods appropriately
  return {
    // HTMLMediaElement properties that might be accessed
    currentTime: player.getCurrentTime ? player.getCurrentTime() : 0,
    duration: player.getDuration ? player.getDuration() : 0,
    paused: false, // We can't know this without additional state tracking

    // HTMLMediaElement methods
    play: player.play,
    pause: player.pause,

    // Additional VideoPlayerHandle methods
    setCurrentTime: player.setCurrentTime,
    seekTo: player.seekTo,
    getCurrentTime: player.getCurrentTime,
    getDuration: player.getDuration,
    toggleFullscreen: player.toggleFullscreen,
  } as MediaPlayerBridge;
}
