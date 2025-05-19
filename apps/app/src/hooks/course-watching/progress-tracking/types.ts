import type { ContentType } from '@learnify/types';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import type React from 'react';
import type {
  WatchedSegmentsState,
  WatchedSegmentsTracker,
} from './watched-segments';

/**
 * Options for the progress tracking hook
 */
export interface UseProgressTrackingOptions {
  /** ID of the lesson being tracked */
  lessonId: string;
  /** Type of content being tracked */
  contentType: ContentType;
  /** Whether the lesson is already completed */
  isCompleted?: boolean;
  /** Whether the user is enrolled in the course */
  isEnrolled?: boolean;
  /** Callback for updating progress */
  onProgressUpdate?: (
    lessonId: string,
    data: UpdateLessonProgressRequest
  ) => void;
  /** Course ID for API calls */
  courseId?: string;
}

/**
 * Return type for the progress tracking hook
 */
export interface ProgressTrackingResult {
  /** Update video progress with current time and duration */
  updateVideoProgress: (currentTime: number, duration: number) => void;
  /** Handle video ended event */
  handleVideoEnded: () => void;
  /** Handle video play event */
  handleVideoPlay: () => void;
  /** Handle video pause event */
  handleVideoPause: () => void;
  /** Update document progress */
  updateDocumentProgress: () => void;
  /** Mark document as complete */
  markDocumentComplete: () => void;
  /** Set player reference */
  setPlayerRef: (player: HTMLMediaElement | null) => void;
  /** Whether to show smart resume dialog */
  showSmartResume: boolean;
  /** Handle smart resume action */
  handleSmartResume: () => void;
  /** Handle restart video action */
  handleRestartVideo: () => void;
  /** Last saved position */
  lastPosition: number;
  /** Get watched segments state */
  getWatchedSegmentsState: () => WatchedSegmentsState | null;
}

/**
 * Internal state for progress tracking
 */
export interface ProgressTrackingState {
  /** Reference to the player element */
  playerRef: React.RefObject<HTMLMediaElement | null>;
  /** Time spent in milliseconds */
  timeSpentRef: React.RefObject<number>;
  /** Last position in seconds */
  lastPositionRef: React.RefObject<number>;
  /** Duration in seconds */
  durationRef: React.RefObject<number>;
  /** Start time for tracking time spent */
  startTimeRef: React.RefObject<number>;
  /** Whether progress has been updated */
  hasUpdatedRef: React.RefObject<boolean>;
  /** Interval reference for tracking time spent */
  intervalRef: React.RefObject<NodeJS.Timeout | null>;
  /** Whether to show smart resume dialog */
  showSmartResume: boolean;
  /** Set whether to show smart resume dialog */
  setShowSmartResume: React.Dispatch<React.SetStateAction<boolean>>;
  /** Watched segments tracker */
  segmentsTrackerRef: React.RefObject<WatchedSegmentsTracker>;
  /** Whether the video is currently playing */
  isPlayingRef: React.RefObject<boolean>;
  /** Minimum watch time reached before tracking begins */
  minWatchTimeReachedRef: React.RefObject<boolean>;
}
