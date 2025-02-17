'use client';

import { useLecture } from '@/hooks/courses';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Button } from '@learnify/design-system/components/ui/button';

const BaseVideoPlayer = dynamic(
  () =>
    import('@/components/global/video-player').then((mod) => mod.VideoPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <Skeleton className="h-full w-full rounded" />
      </div>
    ),
  }
);

interface VideoPlayerProps {
  lectureId: string;
}

export const VideoPlayer = ({ lectureId }: VideoPlayerProps) => {
  const { data, isLoading, error, refetch } = useLecture(lectureId);

  if (isLoading) {
    return (
      <div className="relative aspect-video w-full">
        <Skeleton className="h-full w-full rounded" />
      </div>
    );
  }

  if (error || !data?.lecture) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center bg-black/80">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
          <p className="text-lg text-white">
            {error?.message || 'Failed to load video'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-2 rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const { playbackId, playbackToken, title, poster } = data.lecture;

  return (
    <div className="relative aspect-video w-full">
      <BaseVideoPlayer
        title={title}
        playbackId={playbackId}
        playbackToken={playbackToken}
        poster={poster}
        startTime={0}
      />
    </div>
  );
};
