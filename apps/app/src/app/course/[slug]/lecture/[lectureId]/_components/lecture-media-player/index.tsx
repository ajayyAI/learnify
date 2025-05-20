'use client';

import { useProgressTracking } from '@/hooks/course-watching/progress-tracking';
import { DocumentUtils } from '@/hooks/course-watching/progress-tracking/document-utils';
import { ProgressUpdateFormatter } from '@/hooks/course-watching/progress-tracking/progress-update-formatter';
import { createAppError } from '@/utils/error-handling';
import { ContentType, LessonAccessStatus } from '@learnify/types';
import { memo, useEffect, useRef } from 'react';
import type { LectureMediaPlayerProps } from '../types';
import {
  DocumentContent,
  ErrorState,
  LoadingState,
  LockedContent,
  VideoContent,
} from './components';

/**
 * LectureMediaPlayer component handles rendering of video and document content
 * with proper progress tracking for both content types.
 *
 * This component has been refactored to use smaller, more maintainable components
 * while preserving type safety and functionality.
 */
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
  const progressTracking = useProgressTracking({
    lessonId: lectureId,
    contentType: lesson?.contentType || ContentType.VIDEO,
    isCompleted: isLessonCompleted,
    isEnrolled,
    onProgressUpdate,
    courseId: courseSlug, // Pass courseId for sendBeacon API calls
  });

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

  // Calculate loading state
  const showLoader = isLoading || isNavigating;

  // Rendering logic with conditional returns
  // Show locked content for non-enrolled users
  if (isLocked && !isEnrolled) {
    return <LockedContent courseSlug={courseSlug} />;
  }

  // Show loading state
  if (showLoader || isLoading) {
    return <LoadingState />;
  }

  // Error state
  if (lessonError || !lesson) {
    return <ErrorState error={lessonError} />;
  }

  // Document content rendering
  if (isDocument) {
    // Render document error state if content is missing
    if (!lessonData?.content) {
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

    // Render document content
    return (
      <DocumentContent
        lessonData={lessonData}
        lectureId={lectureId}
        isFullscreen={isFullscreen}
        onFullscreenChange={onFullscreenChange}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        onProgressUpdate={onProgressUpdate}
      />
    );
  }

  // Video content rendering
  if (isVideo && lesson) {
    return (
      <VideoContent
        lesson={lesson}
        lectureId={lectureId}
        isEnrolled={isEnrolled}
        isFreePreview={isFreePreview || false}
        isFullscreen={isFullscreen}
        onFullscreenChange={onFullscreenChange}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        progressTracking={progressTracking}
      />
    );
  }

  // Fallback for unsupported content types
  return (
    <ErrorState
      error={createAppError(
        'This content type is not supported.',
        undefined,
        'UNSUPPORTED_CONTENT_TYPE'
      )}
    />
  );
});
