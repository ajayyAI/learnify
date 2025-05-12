'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  ContentType,
  type CourseAccessStatus,
  LessonAccessStatus,
} from '@learnify/types';
import type { UpdateLessonProgressRequest } from '@learnify/types/dist/course/watching';
import type {
  LessonDetails,
  LessonSummary,
} from '@learnify/types/dist/course/watching';
import { AlertCircle, Loader2, LockIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DocumentViewer } from '../document-viewer';
import { NavigationOverlay } from '../navigation-overlay';

const BaseVideoPlayer = dynamic(
  () =>
    import('@/components/global/video-player').then((mod) => mod.VideoPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    ),
  }
);

interface LectureMediaPlayerProps {
  lectureId: string;
  courseSlug: string;
  isEnrolled: boolean;
  isNavigating: boolean;
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious: boolean;
  disableNext: boolean;
  lessonData?: LessonDetails | null;
  isLoading?: boolean;
  error?: Error | null;
  nextLessonData?: LessonSummary | null;
  prevLessonData?: LessonSummary | null;
  onProgressUpdate?: (
    lessonId: string,
    data: UpdateLessonProgressRequest
  ) => void;
  accessStatus?: CourseAccessStatus;
  isFullscreen?: boolean;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

/**
 * Component for displaying lecture media content (video or document)
 * Optimized to use passed lesson data instead of making redundant API calls
 * Handles progress tracking with server-side validation
 *
 * @biome-ignore lint/complexity/noExcessiveCognitiveComplexity: This component handles multiple content types and states
 */
export const LectureMediaPlayer = ({
  lectureId,
  isEnrolled,
  isNavigating,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  lessonData,
  isLoading,
  error: lessonError,
  onProgressUpdate,
  isFullscreen,
  onFullscreenChange,
  courseSlug,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
}: LectureMediaPlayerProps) => {
  const router = useRouter();
  const lesson = lessonData;
  const [lastReportedPosition, setLastReportedPosition] = useState<number>(0);
  const [_progressUpdateInterval, setProgressUpdateInterval] =
    useState<NodeJS.Timeout | null>(null);
  const [previousContentType, setPreviousContentType] =
    useState<ContentType | null>(null);
  const [isContentTransitioning, setIsContentTransitioning] = useState(false);

  const isVideo = lesson?.contentType === ContentType.VIDEO;
  const isDocument = lesson?.contentType === ContentType.DOCUMENT;
  const isFreePreview = lesson?.isFreePreview;
  const isLocked = lesson?.accessStatus === LessonAccessStatus.LOCKED;

  // Fetch video preview data for free preview videos
  const { data: previewData, isLoading: isPreviewLoading } =
    useLessonVideoPreviewData(lectureId, {
      enabled: isVideo && isFreePreview,
    });

  // Fetch full video data for enrolled users
  const { data: videoData, isLoading: isVideoDataLoading } = useLessonVideoData(
    lectureId,
    { enabled: isVideo && !isFreePreview && isEnrolled }
  );

  // Calculate loading state
  const showLoader =
    isLoading ||
    isNavigating ||
    isContentTransitioning ||
    (isVideo && isFreePreview
      ? isPreviewLoading
      : isEnrolled && isVideoDataLoading);

  const playerRef = useRef<VideoPlayerHandle>(null);

  // Handle keyboard shortcuts for fullscreen toggle
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle 'F' key press if not in an input field or textarea
      const isInputActive =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;

      // Toggle fullscreen with 'f' key (case insensitive)
      if (
        event.key.toLowerCase() === 'f' &&
        onFullscreenChange &&
        !isInputActive
      ) {
        // Prevent default behavior and stop propagation
        event.preventDefault();
        event.stopPropagation();

        // Toggle fullscreen
        onFullscreenChange(!isFullscreen);
      }
    };

    // Only add the event listener if the component is mounted and visible
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isFullscreen, onFullscreenChange]);

  // Handle content type transitions for fullscreen
  useEffect(() => {
    if (!lesson) return;

    // If we have a previous content type and it's different from the current one
    if (
      previousContentType !== null &&
      previousContentType !== lesson.contentType
    ) {
      // Set transitioning state to show loading indicator during content switch
      setIsContentTransitioning(true);

      // If we're in fullscreen and changing content type, exit fullscreen first
      if (isFullscreen && onFullscreenChange) {
        onFullscreenChange(false);
      }

      // Clear transitioning state after a short delay
      const timer = setTimeout(() => {
        setIsContentTransitioning(false);
      }, 300); // Short delay for smooth transition

      return () => clearTimeout(timer);
    }

    // Update previous content type
    setPreviousContentType(lesson.contentType);
  }, [lesson, previousContentType, isFullscreen, onFullscreenChange]);

  // Set up progress tracking for videos
  useEffect(() => {
    // Only track progress for enrolled users
    if (!isVideo || !lesson || !onProgressUpdate || !isEnrolled) return;

    // Initialize with the saved position if available
    if (lesson.progress?.lastPosition) {
      setLastReportedPosition(lesson.progress.lastPosition);
    }

    // Set up interval to periodically update progress
    const interval = setInterval(() => {
      if (!playerRef.current) return;

      const currentTime = playerRef.current.getCurrentTime();
      const duration = playerRef.current.getDuration();

      if (!currentTime || !duration) return;

      // Only update if position has changed significantly (more than 5 seconds)
      if (Math.abs(currentTime - lastReportedPosition) < 5) return;

      setLastReportedPosition(currentTime);

      // Calculate progress percentage
      const progressPercentage = Math.min(
        Math.round((currentTime / duration) * 100),
        100
      );

      // Determine if video is completed (watched more than 90%)
      const isCompleted = progressPercentage >= 90;

      // Update progress
      onProgressUpdate(lectureId, {
        isCompleted,
        progressPercentage,
        timeSpentSeconds: Math.round(currentTime),
        lastPositionSeconds: Math.round(currentTime),
      });
    }, 10000); // Update every 10 seconds

    setProgressUpdateInterval(interval);

    return () => {
      clearInterval(interval);
    };
  }, [
    isVideo,
    lesson,
    onProgressUpdate,
    isEnrolled,
    lastReportedPosition,
    lectureId,
  ]);

  // Handle video completion
  const handleVideoEnded = useCallback(() => {
    if (!onProgressUpdate || !lesson || !isEnrolled) return;

    // Mark as completed
    onProgressUpdate(lectureId, {
      isCompleted: true,
      progressPercentage: 100,
      lastPositionSeconds: 0,
      timeSpentSeconds: lesson.durationSeconds || 0,
    });
  }, [onProgressUpdate, lesson, lectureId, isEnrolled]);

  // Handle fullscreen toggle
  const handleFullscreenToggle = useCallback(
    (fullscreenState: boolean) => {
      if (onFullscreenChange) {
        onFullscreenChange(fullscreenState);
      }
    },
    [onFullscreenChange]
  );

  // Show locked content message for non-enrolled users
  if (isLocked && !isEnrolled) {
    return (
      <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-black/80 p-4">
        <div className="flex max-w-xs flex-col items-center gap-2 text-center text-white sm:max-w-md sm:gap-4">
          <LockIcon
            aria-hidden="true"
            className="h-10 w-10 text-purple-400 sm:h-16 sm:w-16"
          />
          <h2 className="font-semibold text-lg sm:text-xl">Content Locked</h2>
          <p className="text-gray-300 text-sm sm:text-base">
            Enroll to access all course materials.
          </p>
          <Button
            onClick={() => {
              router.push(`/course/${courseSlug}`);
            }}
            size="sm"
            className="mt-1 sm:mt-2"
            variant="default"
          >
            Enroll Now
          </Button>
        </div>
      </div>
    );
  }

  if (showLoader) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (lessonError || !lesson) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center bg-black/80">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertCircle aria-hidden="true" className="h-10 w-10 text-red-500" />
          <p className="text-lg text-white">
            {lessonError?.message || 'Failed to load content'}
          </p>
          <Button
            className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
            onClick={() => window.location.reload()}
            size="sm"
            variant="outline"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // Render document content if available
  if (isDocument && !showLoader && lessonData?.content) {
    const isLessonCompleted = lessonData.progress?.isCompleted || false;

    return (
      <div className="transition-opacity duration-300">
        <DocumentViewer
          content={lessonData.content.body || ''}
          disableNext={disableNext}
          disablePrevious={disablePrevious}
          isCompleted={isLessonCompleted}
          isEnrolled={isEnrolled}
          isFullscreen={isFullscreen}
          lessonTitle={lessonData.title}
          onFullscreenChange={handleFullscreenToggle}
          onNext={onNext}
          onPrevious={onPrevious}
          onProgressUpdate={
            isEnrolled && onProgressUpdate && !isLessonCompleted
              ? (data: { isCompleted: boolean; progressPercentage: number }) =>
                  onProgressUpdate(lectureId, {
                    isCompleted: data.isCompleted,
                    progressPercentage: data.progressPercentage,
                    timeSpentSeconds: 5, // Approximate time spent
                  })
              : undefined
          }
        />
      </div>
    );
  }

  // Render document placeholder if loading
  if (isDocument && showLoader) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  // Render document error state
  if (isDocument && !showLoader && !lessonData?.content) {
    return (
      <div className="relative flex aspect-video w-full flex-col items-center justify-center gap-4 bg-black/80 p-4 text-center text-white">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <div>
          <h3 className="font-bold text-xl">Content Unavailable</h3>
          <p className="mt-2 text-gray-300">
            The document content could not be loaded. Please try again later.
          </p>
        </div>
      </div>
    );
  }

  // Video playback: full or preview
  const playbackData = isFreePreview ? previewData : videoData;
  if (!playbackData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-black/80">
        <p className="text-white">Video unavailable</p>
      </div>
    );
  }

  const { playbackId, tokens, thumbnailUrl } = playbackData;
  const startTime = lesson.progress?.lastPosition || 0;

  return (
    <div className="group relative aspect-video w-full transition-opacity duration-300">
      <BaseVideoPlayer
        isFullscreen={isFullscreen}
        onEnded={handleVideoEnded}
        onFullscreenChange={handleFullscreenToggle}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        ref={playerRef}
        startTime={startTime}
        title={lesson.title}
        autoPlay
      />
      <NavigationOverlay
        disableNext={disableNext}
        disablePrevious={disablePrevious}
        onNext={onNext}
        onPrevious={onPrevious}
        alwaysVisible={true}
      />
    </div>
  );
};
