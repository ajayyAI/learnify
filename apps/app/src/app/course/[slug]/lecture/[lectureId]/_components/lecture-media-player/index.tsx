'use client';

import { useProgress } from '@/hooks/course-watching/progress-tracking/context/progress-context';
import { useProgressTracking } from '@/hooks/course-watching/progress-tracking/hooks';
import { createAppError } from '@/utils/error-handling';
import { ContentType, LessonAccessStatus } from '@learnify/types';
import type { LessonDetails } from '@learnify/types';
import { memo } from 'react';
import {
  DocumentContent,
  ErrorState,
  LoadingState,
  LockedContent,
  VideoContent,
} from './components';

/**
 * Main exported component that serves as the entry point
 * This component now only accepts the minimal props needed and relies on context for the rest
 */
/**
 * Type for the simplified props needed by LectureMediaPlayer
 */
interface SimplifiedLectureMediaPlayerProps {
  isNavigating: boolean;
  lessonData: LessonDetails | null;
  isLoading: boolean;
  error: Error | null;
  courseSlug: string;
}

export const LectureMediaPlayer = memo(function LectureMediaPlayer({
  isNavigating,
  lessonData,
  isLoading,
  error: lessonError,
  courseSlug, // We still need courseSlug for the LockedContent component
}: SimplifiedLectureMediaPlayerProps) {
  return (
    <LectureMediaPlayerContent
      isNavigating={isNavigating}
      lessonData={lessonData}
      isLoading={isLoading}
      lessonError={lessonError}
      courseSlug={courseSlug}
    />
  );
});

/**
 * Content renderer component for both document and video content
 */
const ContentRenderer = memo(function ContentRenderer({
  lesson,
  lectureId,
  isEnrolled,
  isFreePreview,
  contentType,
  progress,
  navigation,
  fullscreen,
}: {
  lesson: LessonDetails;
  lectureId: string;
  isEnrolled: boolean;
  isFreePreview: boolean;
  contentType: ContentType;
  progress: ReturnType<typeof useProgressTracking>;
  navigation: {
    onPrevious: () => void;
    onNext: () => void;
    disablePrevious: boolean;
    disableNext: boolean;
  };
  fullscreen: {
    isFullscreen: boolean;
    onFullscreenChange: (isFullscreen: boolean) => void;
  };
}) {
  // Document content
  if (contentType === ContentType.DOCUMENT) {
    if (!lesson.content) {
      return (
        <ErrorState
          error={createAppError(
            'The document content could not be loaded. Please try again later.'
          )}
          onRetry={() => window.location.reload()}
        />
      );
    }

    return (
      <DocumentContent
        lesson={lesson}
        lectureId={lectureId}
        progress={progress}
        navigation={navigation}
        fullscreen={fullscreen}
      />
    );
  }

  // Video content
  if (contentType === ContentType.VIDEO) {
    return (
      <VideoContent
        lesson={lesson}
        lectureId={lectureId}
        isEnrolled={isEnrolled}
        isFreePreview={isFreePreview}
        progress={progress}
        navigation={navigation}
        fullscreen={fullscreen}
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

/**
 * Main content component that handles the actual rendering logic
 */

/**
 * Props for the internal content component
 */
interface LectureMediaPlayerContentProps {
  isNavigating: boolean;
  lessonData: LessonDetails | null;
  isLoading: boolean;
  lessonError: Error | null;
  courseSlug: string;
}

const LectureMediaPlayerContent = memo(function LectureMediaPlayerContent({
  isNavigating,
  lessonData,
  isLoading,
  lessonError,
  courseSlug,
}: LectureMediaPlayerContentProps) {
  // Get all values directly from the combined context
  const {
    courseId: effectiveCourseId,
    lessonId: effectiveLessonId,
    isEnrolled: effectiveIsEnrolled,
    navigation: effectiveNavigation,
    fullscreen: effectiveFullscreen,
  } = useProgress();

  // Basic lesson properties
  const lesson = lessonData;
  const contentType = lesson?.contentType ?? ContentType.DOCUMENT;
  const isFreePreview = lesson?.isFreePreview ?? false;
  const isLocked = lesson?.accessStatus === LessonAccessStatus.LOCKED;

  // Loading state
  const showLoader = isLoading || isNavigating;

  // Content progress tracking
  const content = lesson?.content?.body ?? '';

  const progress = useProgressTracking({
    courseId: effectiveCourseId,
    lessonId: effectiveLessonId,
    contentType,
    content,
    isEnrolled: effectiveIsEnrolled,
    autoStart: false,
  });

  // Handle loading, error, and locked states
  if (isLocked && !effectiveIsEnrolled)
    return <LockedContent courseSlug={courseSlug} />;
  if (showLoader) return <LoadingState />;
  if (lessonError || !lesson) return <ErrorState error={lessonError || null} />;

  // Use navigation and fullscreen directly from context
  const navigationProps = effectiveNavigation;
  const fullscreenProps = effectiveFullscreen;

  // Render the appropriate content based on content type
  return (
    <ContentRenderer
      lesson={lesson}
      lectureId={effectiveLessonId}
      isEnrolled={effectiveIsEnrolled}
      isFreePreview={isFreePreview ?? false}
      contentType={contentType}
      progress={progress}
      navigation={navigationProps}
      fullscreen={fullscreenProps}
    />
  );
});
