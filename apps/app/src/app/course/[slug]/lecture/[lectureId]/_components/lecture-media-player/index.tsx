'use client';

import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import { useLesson } from '@/hooks/course-lessons';
import { Button } from '@learnify/design-system/components/ui/button';
import { ContentType } from '@learnify/types/dist';
import { AlertCircle, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';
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
}

export const LectureMediaPlayer = ({
  lectureId,
  isNavigating,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
}: LectureMediaPlayerProps) => {
  const {
    data: lesson,
    isLoading: isLessonLoading,
    error: lessonError,
    refetch: refetchLesson,
  } = useLesson(lectureId);
  const isVideo = lesson?.contentType === ContentType.VIDEO;
  const isDocument = lesson?.contentType === ContentType.DOCUMENT;
  const isFreePreview = isVideo && lesson.isFreePreview;
  const { data: previewData, isLoading: isPreviewLoading } =
    useLessonVideoPreviewData(lectureId, { enabled: isFreePreview });
  const { data: videoData, isLoading: isVideoDataLoading } = useLessonVideoData(
    lectureId,
    { enabled: isVideo && !isFreePreview }
  );
  const showLoader =
    isLessonLoading ||
    isNavigating ||
    (isFreePreview ? isPreviewLoading : isVideoDataLoading);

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
            onClick={() => refetchLesson()}
            className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (isDocument) {
    return (
      <DocumentViewer
        content={lesson.content?.body || ''}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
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
  return (
    <div className="group relative aspect-video w-full">
      <BaseVideoPlayer
        title={lesson.title}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        startTime={0}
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
