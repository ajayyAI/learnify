'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import { createMediaBridge } from '@/hooks/course-watching/player-types';
import { useProgressTracking } from '@/hooks/course-watching/progress-tracking';
import { DocumentUtils } from '@/hooks/course-watching/progress-tracking/document-utils';
import { ProgressUpdateFormatter } from '@/hooks/course-watching/progress-tracking/progress-update-formatter';
import {
  createAppError,
  getUserFriendlyErrorMessage,
} from '@/utils/error-handling';
import { Button } from '@learnify/design-system/components/ui/button';
import { ContentType, LessonAccessStatus } from '@learnify/types';
import { AlertCircle, Loader2, LockIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { memo, useEffect, useRef } from 'react';
import { DocumentViewer } from '../document-viewer';
import { NavigationOverlay } from '../navigation-overlay';
import type { LectureMediaPlayerProps } from '../types';

// Lazy load video player component
const BaseVideoPlayer = dynamic(
  () =>
    import('@/components/global/video-player').then((mod) => mod.VideoPlayer),
  {
    ssr: false,
    loading: () => <LoadingState />,
  }
);

// Extracted loading component
const LoadingState = () => (
  <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
    <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
  </div>
);

// Extracted locked content component
const LockedContent = ({ courseSlug }: { courseSlug: string }) => {
  const router = useRouter();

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
          onClick={() => router.push(`/course/${courseSlug}`)}
          size="sm"
          className="mt-1 sm:mt-2"
          variant="default"
        >
          Enroll Now
        </Button>
      </div>
    </div>
  );
};

// Extracted loading state component for lecture content
const LectureLoadingState = () => (
  <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
    <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
  </div>
);

// Extracted error state component
const ErrorState = ({
  error,
  onRetry = () => window.location.reload(),
}: { error: unknown; onRetry?: () => void }) => {
  // Use our unified error handling to get a user-friendly message
  const errorMessage = error
    ? getUserFriendlyErrorMessage(error)
    : 'Failed to load content';

  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center bg-black/80">
      <div className="flex flex-col items-center gap-2 text-center">
        <AlertCircle aria-hidden="true" className="h-10 w-10 text-red-500" />
        <p className="text-lg text-white">{errorMessage}</p>
        <Button
          className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
          onClick={onRetry}
          size="sm"
          variant="outline"
        >
          Retry
        </Button>
      </div>
    </div>
  );
};

/**
 * LectureMediaPlayer component handles rendering of video and document content
 * with proper progress tracking for both content types
 */

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export const LectureMediaPlayer = memo(function LectureMediaPlayer({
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
}: LectureMediaPlayerProps) {
  // Initialize refs at the top level
  const playerRef = useRef<VideoPlayerHandle>(null);
  const autoCompleteTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Extract lesson data
  const lesson = lessonData;

  // Determine content type - these are not hooks, just variable assignments
  const isVideo = lesson?.contentType === ContentType.VIDEO;
  const isDocument = lesson?.contentType === ContentType.DOCUMENT;
  const isFreePreview = lesson?.isFreePreview;
  const isLocked = lesson?.accessStatus === LessonAccessStatus.LOCKED;
  const isLessonCompleted = lesson?.progress?.isCompleted || false;

  // Use progress tracking hook - always called unconditionally
  const {
    updateVideoProgress,
    handleVideoEnded,
    showSmartResume,
    handleSmartResume,
    handleRestartVideo,
    setPlayerRef,
    lastPosition,
    handleVideoPlay,
    handleVideoPause,
  } = useProgressTracking({
    lessonId: lectureId,
    contentType: lesson?.contentType || ContentType.VIDEO,
    isCompleted: isLessonCompleted,
    isEnrolled,
    onProgressUpdate,
    courseId: courseSlug, // Pass courseId for sendBeacon API calls
  });

  // Fetch video preview data - always called unconditionally with enabled flag
  const { data: previewData, isLoading: isPreviewLoading } =
    useLessonVideoPreviewData(lectureId, { enabled: isVideo && isFreePreview });

  // Fetch full video data - always called unconditionally with enabled flag
  const { data: videoData, isLoading: isVideoDataLoading } = useLessonVideoData(
    lectureId,
    { enabled: isVideo && !isFreePreview && isEnrolled }
  );

  // Document progress tracking effect - always called unconditionally
  useEffect(() => {
    // Clean up any existing timer
    if (autoCompleteTimerRef.current) {
      clearTimeout(autoCompleteTimerRef.current);
      autoCompleteTimerRef.current = null;
    }

    // Only proceed for document content with enrolled users that haven't completed the lesson
    if (
      !isDocument ||
      !isEnrolled ||
      !lessonData?.content ||
      isLessonCompleted
    ) {
      return;
    }

    // Get reading time (either from readingTimeMinutes or calculated from content)
    const readingTimeMs = DocumentUtils.getReadingTimeMs(lessonData);

    // Use the new adaptive auto-completion timer based on document length
    const autoCompleteTime =
      DocumentUtils.calculateAutoCompletionTime(readingTimeMs);

    // Set up the auto-completion timer
    autoCompleteTimerRef.current = setTimeout(() => {
      if (onProgressUpdate) {
        onProgressUpdate(
          lectureId,
          ProgressUpdateFormatter.formatDocumentCompletion()
        );
      }
    }, autoCompleteTime);

    return () => {
      if (autoCompleteTimerRef.current) {
        clearTimeout(autoCompleteTimerRef.current);
        autoCompleteTimerRef.current = null;
      }
    };
  }, [
    isDocument,
    isEnrolled,
    isLessonCompleted,
    lectureId,
    lessonData,
    onProgressUpdate,
  ]);

  // Calculate loading state - not a hook, just a variable assignment
  const showLoader =
    isLoading ||
    isNavigating ||
    (isVideo && isFreePreview
      ? isPreviewLoading
      : isEnrolled && isVideoDataLoading);

  // Rendering logic with conditional returns
  // Show locked content for non-enrolled users
  if (isLocked && !isEnrolled) {
    return <LockedContent courseSlug={courseSlug} />;
  }

  // Show loading state
  if (showLoader || isLoading) {
    return <LectureLoadingState />;
  }

  // Error state
  if (lessonError || !lesson) {
    return <ErrorState error={lessonError} />;
  }

  // Render appropriate content based on type
  // Document content rendering
  if (isDocument && lessonData?.content) {
    return (
      <div className="transition-opacity duration-300">
        <DocumentViewer
          content={lessonData.content.body || ''}
          disableNext={disableNext}
          disablePrevious={disablePrevious}
          lessonTitle={lessonData.title}
          isFullscreen={isFullscreen}
          onFullscreenChange={onFullscreenChange}
          onNext={onNext}
          onPrevious={onPrevious}
          isCompleted={lessonData.progress?.isCompleted || false}
          onProgressUpdate={() => {
            // Manual completion - directly call the parent's progress update
            if (onProgressUpdate && lessonData?.content) {
              onProgressUpdate(
                lectureId,
                ProgressUpdateFormatter.formatDocumentCompletion()
              );
            }
          }}
        />
      </div>
    );
  }

  // Render document error state
  if (isDocument && !lessonData?.content) {
    return (
      <ErrorState
        error={createAppError(
          'The document content could not be loaded. Please try again later.',
          undefined,
          'DOCUMENT_CONTENT_MISSING'
        )}
        onRetry={() => window.location.reload()}
      />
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
        onFullscreenChange={onFullscreenChange}
        onTimeUpdate={(currentTime, duration) =>
          updateVideoProgress(currentTime, duration)
        }
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        ref={(player) => {
          // Set the local ref
          playerRef.current = player;
          // Use our type-safe bridge to convert VideoPlayerHandle to MediaPlayerBridge
          setPlayerRef(createMediaBridge(player));
        }}
        // Use the lastPosition from progress tracking if available
        startTime={lastPosition > 0 ? lastPosition : startTime}
        title={lesson.title}
        autoPlay
        // Smart resume integration
        showSmartResume={showSmartResume}
        onSmartResume={handleSmartResume}
        onRestartVideo={handleRestartVideo}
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
});
