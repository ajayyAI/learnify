import type {
  LessonDetails,
  LessonSummary,
  UpdateLessonProgressRequest,
} from '@learnify/types';

/**
 * Progress tracking data for a lesson
 */
export interface LessonProgress {
  /** Last playback position in seconds */
  lastPosition: number;
  /** Total time spent on this lesson in seconds */
  timeSpent: number;
  /** Whether the lesson is completed */
  isCompleted: boolean;
  /** Timestamp of the last update */
  lastUpdated: number;
}

/**
 * Progress update request with additional fields
 */
export interface ProgressUpdateData extends UpdateLessonProgressRequest {
  /** Optional last position in seconds */
  lastPositionSeconds?: number;
  /** Optional time spent in seconds */
  timeSpentSeconds?: number;
}

/**
 * Props for the document viewer component
 */
export interface DocumentViewerProps {
  /** HTML content to display */
  content: string;
  /** Handler for navigating to previous lesson */
  onPrevious: () => void;
  /** Handler for navigating to next lesson */
  onNext: () => void;
  /** Whether previous navigation is disabled */
  disablePrevious: boolean;
  /** Whether next navigation is disabled */
  disableNext: boolean;
  /** Title of the lesson */
  lessonTitle?: string;
  /** Whether the viewer is in fullscreen mode */
  isFullscreen?: boolean;
  /** Handler for fullscreen state changes */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** Handler for progress updates */
  onProgressUpdate?: () => void;
  /** Whether the lesson is already completed */
  isCompleted?: boolean;
}

/**
 * Props for the lecture media player component
 */
export interface LectureMediaPlayerProps {
  /** ID of the current lecture */
  lectureId: string;
  /** Slug of the course */
  courseSlug: string;
  /** Whether the user is enrolled in the course */
  isEnrolled: boolean;
  /** Whether navigation is in progress */
  isNavigating: boolean;
  /** Handler for navigating to previous lesson */
  onPrevious: () => void;
  /** Handler for navigating to next lesson */
  onNext: () => void;
  /** Whether previous navigation is disabled */
  disablePrevious: boolean;
  /** Whether next navigation is disabled */
  disableNext: boolean;
  /** Details of the current lesson */
  lessonData?: LessonDetails | null;
  /** Whether lesson data is loading */
  isLoading?: boolean;
  /** Error from lesson data loading */
  error?: Error | null;
  /** Data for the next lesson */
  nextLessonData?: LessonSummary | null;
  /** Data for the previous lesson */
  prevLessonData?: LessonSummary | null;
  /** Handler for progress updates */
  onProgressUpdate?: (
    lessonId: string,
    data: UpdateLessonProgressRequest
  ) => void;
  /** Whether the player is in fullscreen mode */
  isFullscreen?: boolean;
  /** Handler for fullscreen state changes */
  onFullscreenChange?: (isFullscreen: boolean) => void;
}
