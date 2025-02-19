// Rename the file to: lecture-media-player/index.tsx

'use client';

import { useLecture } from '@/hooks/courses';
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
  const { data, isLoading, error, refetch } = useLecture(lectureId);
  const showLoader = isLoading || isNavigating;

  if (showLoader) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center bg-black/80">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (error || !data?.lecture) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center bg-black/80">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
          <p className="text-lg text-white">
            {error?.message || 'Failed to load content'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (data.lecture.type === ContentType.DOCUMENT) {
    return (
      <DocumentViewer
        content={data.lecture?.content?.text || ''}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
      />
    );
  }

  const { playbackId, playbackToken, title, poster } = data.lecture;
  return (
    <div className="group relative aspect-video w-full">
      <BaseVideoPlayer
        title={title}
        playbackId={playbackId}
        playbackToken={playbackToken}
        poster={poster}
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
