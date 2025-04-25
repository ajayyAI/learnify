'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import { useLesson } from '@/hooks/course-lessons';
import { Button } from '@learnify/design-system/components/ui/button';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import type { LessonWithAccessControl } from '@learnify/types';
import { ContentType } from '@learnify/types/dist';
import { AlertCircle, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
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
  isNavigating: boolean;
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious: boolean;
  disableNext: boolean;
  lessonData?: LessonWithAccessControl | null;
  isLoading?: boolean;
  error?: Error | null;
  nextLessonData?: LessonWithAccessControl | null;
  prevLessonData?: LessonWithAccessControl | null;
  onProgressUpdate?: (
    lessonId: string,
    data: UpdateLessonProgressRequest
  ) => void;
}

/**
 * Component for displaying lecture media content (video or document)
 * Optimized to use passed lesson data instead of making redundant API calls
 * Handles progress tracking with server-side validation
 */
export const LectureMediaPlayer = ({
  lectureId,
  isNavigating,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  lessonData,
  isLoading,
  error: lessonError,
  onProgressUpdate,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
}: LectureMediaPlayerProps) => {
  const lesson = lessonData;
  const isLessonLoading = isLoading;
  const [lastReportedPosition, setLastReportedPosition] = useState<number>(0);
  const [_progressUpdateInterval, setProgressUpdateInterval] =
    useState<NodeJS.Timeout | null>(null);

  const isVideo = lesson?.contentType === ContentType.VIDEO;
  const isDocument = lesson?.contentType === ContentType.DOCUMENT;
  const isFreePreview = isVideo && lesson?.isFreePreview;

  // Fetch detailed lesson data for document content
  const { data: detailedLessonData, isLoading: isDetailedLessonLoading } =
    useLesson(
      lectureId,
      { includeResources: true, includeMedia: true },
      { enabled: isDocument }
    );

  const { data: previewData, isLoading: isPreviewLoading } =
    useLessonVideoPreviewData(lectureId, {
      enabled: isFreePreview,
    });
  const { data: videoData, isLoading: isVideoDataLoading } = useLessonVideoData(
    lectureId,
    { enabled: isVideo && !isFreePreview }
  );

  const showLoader =
    isLessonLoading ||
    isNavigating ||
    (isDocument && isDetailedLessonLoading) ||
    (isFreePreview ? isPreviewLoading : isVideoDataLoading);

  const playerRef = useRef<VideoPlayerHandle>(null);

  // Set up progress tracking for videos
  useEffect(() => {
    if (!isVideo || !lesson || !onProgressUpdate) return;

    // Initialize with the saved position if available
    if (lesson.progress?.lastPosition) {
      setLastReportedPosition(lesson.progress.lastPosition);
    }

    // Set up interval to periodically update progress
    const interval = setInterval(() => {
      if (playerRef.current) {
        const currentTime = playerRef.current.getCurrentTime();
        const duration = playerRef.current.getDuration();

        // Only update if position has changed significantly (5+ seconds)
        if (Math.abs(currentTime - lastReportedPosition) >= 5) {
          setLastReportedPosition(currentTime);

          // Calculate progress percentage
          const progressPercentage =
            duration > 0 ? Math.round((currentTime / duration) * 100) : 0;

          // Update progress on server
          onProgressUpdate(lectureId, {
            lastPositionSeconds: Math.floor(currentTime),
            progressPercentage,
            timeSpentSeconds: 5, // Approximate time since last update
            watchedSeconds: Math.floor(currentTime - lastReportedPosition),
            isCompleted: progressPercentage >= 90, // Mark as completed if watched 90%+
          });
        }
      }
    }, 5000); // Update every 5 seconds

    setProgressUpdateInterval(interval);

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [lectureId, lesson, isVideo, onProgressUpdate, lastReportedPosition]);

  // Mark document as completed when viewed
  useEffect(() => {
    if (
      isDocument &&
      lesson &&
      onProgressUpdate &&
      !lesson.progress?.isCompleted
    ) {
      // Mark document as viewed/completed after 5 seconds
      const timeout = setTimeout(() => {
        onProgressUpdate(lectureId, {
          isCompleted: true,
          progressPercentage: 100,
          timeSpentSeconds: 5,
        });
      }, 5000);

      return () => clearTimeout(timeout);
    }
  }, [isDocument, lesson, lectureId, onProgressUpdate]);

  // Handle video completion
  const handleVideoEnded = () => {
    if (onProgressUpdate) {
      onProgressUpdate(lectureId, {
        isCompleted: true,
        progressPercentage: 100,
        lastPositionSeconds: lesson?.durationSeconds || 0,
      });
    }
  };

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
          <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
          <p className="text-lg text-white">
            {lessonError?.message || 'Failed to load content'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // Render document content if available
  if (isDocument && !showLoader && detailedLessonData?.content) {
    return (
      <DocumentViewer
        content={detailedLessonData.content.body || ''}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
      />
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
  if (isDocument && !showLoader && !detailedLessonData?.content) {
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
    <div className="group relative aspect-video w-full">
      <BaseVideoPlayer
        ref={playerRef}
        title={lesson.title}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        startTime={startTime}
        onEnded={handleVideoEnded}
      />
      <NavigationOverlay
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
      />
    </div>
  );
};
