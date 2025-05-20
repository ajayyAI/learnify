import type { VideoPlayerHandle } from '@/components/global/video-player';
import type { MediaPlayerBridge } from '@/hooks/course-watching/player-types';
import type {
  LessonDetails,
  UpdateLessonProgressRequest,
} from '@learnify/types';
import type React from 'react';

/**
 * Props for the video player component
 */
export interface VideoPlayerProps {
  /** Playback ID for the video */
  playbackId: string;
  /** Playback token for the video */
  playbackToken?: string;
  /** Thumbnail URL for the video */
  thumbnailUrl?: string;
  /** Start time in seconds */
  startTime: number;
  /** Title of the video */
  title: string;
  /** Whether to autoplay the video */
  autoPlay: boolean;
  /** Whether the player is in fullscreen mode */
  isFullscreen?: boolean;
  /** Handler for fullscreen state changes */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** Handler for video end event */
  onEnded: () => void;
  /** Handler for video time update event */
  onTimeUpdate: (currentTime: number, duration: number) => void;
  /** Handler for video play event */
  onPlay: () => void;
  /** Handler for video pause event */
  onPause: () => void;
  /** Whether to show smart resume UI */
  showSmartResume: boolean;
  /** Handler for smart resume action */
  onSmartResume: () => void;
  /** Handler for restart video action */
  onRestartVideo: () => void;
  /** Ref setter for the video player */
  setPlayerRef: (player: VideoPlayerHandle | null) => void;
}

/**
 * Props for the document content component
 */
export interface DocumentContentProps {
  /** Lesson data */
  lessonData: LessonDetails;
  /** ID of the current lecture */
  lectureId: string;
  /** Whether the player is in fullscreen mode */
  isFullscreen?: boolean;
  /** Handler for fullscreen state changes */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** Handler for navigation to previous lesson */
  onPrevious: () => void;
  /** Handler for navigation to next lesson */
  onNext: () => void;
  /** Whether previous navigation is disabled */
  disablePrevious: boolean;
  /** Whether next navigation is disabled */
  disableNext: boolean;
  /** Handler for progress updates */
  onProgressUpdate?: (
    lessonId: string,
    data: UpdateLessonProgressRequest
  ) => void;
}

/**
 * Props for the video content component
 */
export interface VideoContentProps {
  /** Lesson data */
  lesson: LessonDetails;
  /** ID of the current lecture */
  lectureId: string;
  /** Whether the user is enrolled in the course */
  isEnrolled: boolean;
  /** Whether the video is a free preview */
  isFreePreview: boolean;
  /** Whether the player is in fullscreen mode */
  isFullscreen?: boolean;
  /** Handler for fullscreen state changes */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** Handler for navigation to previous lesson */
  onPrevious: () => void;
  /** Handler for navigation to next lesson */
  onNext: () => void;
  /** Whether previous navigation is disabled */
  disablePrevious: boolean;
  /** Whether next navigation is disabled */
  disableNext: boolean;
  /** Progress tracking handlers and state */
  progressTracking: {
    updateVideoProgress: (currentTime: number, duration: number) => void;
    handleVideoEnded: () => void;
    showSmartResume: boolean;
    handleSmartResume: () => void;
    handleRestartVideo: () => void;
    setPlayerRef: (player: MediaPlayerBridge | null) => void;
    lastPosition: number;
    handleVideoPlay: () => void;
    handleVideoPause: () => void;
  };
}

/**
 * Props for the error state component
 */
export interface ErrorStateProps {
  /** Error object or message */
  error: unknown;
  /** Handler for retry action */
  onRetry?: () => void;
}

/**
 * Props for the locked content component
 */
export interface LockedContentProps {
  /** Slug of the course */
  courseSlug: string;
}

/**
 * Props for the media player container
 */
export interface MediaPlayerContainerProps {
  /** Whether the player is in fullscreen mode */
  isFullscreen?: boolean;
  /** Children components */
  children: React.ReactNode;
}
