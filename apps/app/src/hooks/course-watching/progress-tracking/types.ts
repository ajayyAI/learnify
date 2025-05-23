import type { VideoPlayerHandle } from '@/components/global/video-player';
import type { ContentType, LessonDetails } from '@learnify/types';
import type React from 'react';

/**
 * Result of the useProgressTracking hook
 */
export interface ProgressTrackingResult {
  readonly progress: number;
  readonly isCompleted: boolean;
  readonly videoProps: VideoPlayerProps;
  readonly documentProps: DocumentViewerProps;
  readonly resumeOptions: VideoResumeOptions;
  readonly updateProgress: (progressPercentage: number) => void;
  readonly markComplete: () => void;
  readonly markAsComplete: () => void; // Alias for backward compatibility
  readonly markIncomplete: () => void;
}

/**
 * Base progress data interface shared by all content types
 */
export interface BaseProgressData {
  readonly lessonId: string;
  readonly courseId: string;
  readonly contentType: ContentType;
  readonly isCompleted: boolean;
  readonly progressPercentage: number;
  readonly timeSpentMs: number;
  readonly lastUpdated: number;
}

/**
 * Video-specific progress data
 */
export interface VideoProgressData extends BaseProgressData {
  readonly contentType: ContentType.VIDEO;
  readonly lastPosition: number;
  readonly duration: number;
  readonly watchedSegments: WatchedSegmentsState | null;
}

/**
 * Document-specific progress data
 */
export interface DocumentProgressData extends BaseProgressData {
  readonly contentType: ContentType.DOCUMENT;
}

/**
 * Union type for all progress data types
 */
export type ProgressData = VideoProgressData | DocumentProgressData;

/**
 * Progress update request for API
 */
export interface ProgressUpdateRequest {
  readonly lessonId: string;
  readonly isCompleted?: boolean;
  readonly progressPercentage?: number;
  readonly lastPositionSeconds?: number;
  readonly timeSpentSeconds?: number;
  readonly watchedSeconds?: number;
}

/**
 * Watched segments state for video progress tracking
 */
export interface WatchedSegmentsState {
  readonly segments: boolean[];
  readonly segmentSize: number;
  readonly watchedSegments: number;
  readonly totalSegments: number;
  readonly watchedPercentage: number;
}

/**
 * API client configuration
 */
export interface ApiClientConfig {
  readonly maxRetries: number;
  readonly retryDelay: number;
  readonly batchSize: number;
  readonly offlineSupport: boolean;
}

/**
 * Progress manager options
 */
export interface ProgressManagerOptions {
  readonly syncEnabled?: boolean;
  readonly isEnrolled?: boolean;
}

/**
 * Course progress summary
 */
export interface CourseProgressSummary {
  readonly completedLessons: number;
  readonly totalLessons: number;
  readonly progressPercentage: number;
}

/**
 * Content progress options
 */
export interface ContentProgressOptions {
  readonly courseId: string;
  readonly lessonId: string;
  readonly contentType: ContentType;
  readonly content?: string;
  readonly isEnrolled?: boolean;
  readonly autoStart?: boolean;
  readonly onComplete?: () => void;
}

/**
 * Video player props
 */
export interface VideoPlayerProps {
  readonly ref: React.RefObject<VideoPlayerHandle | null>;
  readonly onPlay: () => void;
  readonly onPause: () => void;
  readonly onTimeUpdate: (currentTime: number, duration: number) => void;
  readonly onEnded: () => void;
  readonly onSeeked: () => void;
  readonly onLoadedMetadata: () => void;
}

/**
 * Document viewer props
 */
export interface DocumentViewerProps {
  readonly ref: React.RefObject<HTMLDivElement | null>;
  readonly onScroll: () => void;
  readonly onVisibilityChange: (visible: boolean) => void;
  readonly markAsComplete: () => void;
}

/**
 * Video resume options
 */
export interface VideoResumeOptions {
  readonly showResumePrompt: boolean;
  readonly lastPosition: number;
  readonly handleResumeFromPosition: () => void;
  readonly handleRestartVideo: () => void;
  readonly dismissResumePrompt: () => void;
}

/**
 * Progress update queue item
 */
export interface ProgressUpdateQueueItem {
  readonly courseId: string;
  readonly lessonId: string;
  readonly data: ProgressUpdateRequest;
  readonly timestamp: number;
  retryCount: number;
}

/**
 * Props for the document content component
 */
export interface DocumentContentProps {
  /** Lesson data */
  lesson: LessonDetails;
  /** Enhanced progress utilities */
  progress: ProgressTrackingResult;
  /** Lecture ID */
  lectureId: string;
  /** Navigation utilities */
  navigation: {
    /** Handler for navigating to previous lesson */
    onPrevious: () => void;
    /** Handler for navigating to next lesson */
    onNext: () => void;
    /** Whether previous navigation is disabled */
    disablePrevious: boolean;
    /** Whether next navigation is disabled */
    disableNext: boolean;
  };
  /** Fullscreen utilities */
  fullscreen: {
    /** Whether the player is in fullscreen mode */
    isFullscreen?: boolean;
    /** Handler for fullscreen state changes */
    onFullscreenChange?: (isFullscreen: boolean) => void;
  };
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
  /** Enhanced progress utilities */
  progress: ProgressTrackingResult;
  /** Navigation utilities */
  navigation: {
    /** Handler for navigating to previous lesson */
    onPrevious: () => void;
    /** Handler for navigating to next lesson */
    onNext: () => void;
    /** Whether previous navigation is disabled */
    disablePrevious: boolean;
    /** Whether next navigation is disabled */
    disableNext: boolean;
  };
  /** Fullscreen utilities */
  fullscreen: {
    /** Whether the player is in fullscreen mode */
    isFullscreen?: boolean;
    /** Handler for fullscreen state changes */
    onFullscreenChange?: (isFullscreen: boolean) => void;
  };
}
