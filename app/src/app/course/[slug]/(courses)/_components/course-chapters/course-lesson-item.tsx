'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { LoaderOverlay } from '@/components/global/video-player/loader-overlay';
import { VideoModal } from '@/components/ui/video-modal';
import { useLessonVideoPreviewData } from '@/hooks/assets';
import { ContentType } from '@/types';
import { formatDuration } from '@/utils';
import type { LessonWithDuration } from '@/utils';
import { FileText, PlayCircle } from 'lucide-react';
import type { FC } from 'react';
import { useState } from 'react';

interface ContentItemProps {
  lesson: LessonWithDuration & {
    description?: string | null;
    displayOrder?: number;
  };
}

export const ContentItem: FC<ContentItemProps> = ({ lesson }) => {
  const [isPreviewOpen, setPreviewOpen] = useState(false);
  const { data: videoData, isLoading: isVideoLoading } =
    useLessonVideoPreviewData(lesson.id, { enabled: isPreviewOpen });

  return (
    <div
      className="flex items-center justify-between rounded-md"
      key={lesson.id}
    >
      <div className="flex items-center gap-3">
        {lesson.contentType === ContentType.VIDEO ? (
          <PlayCircle className="h-4 w-4 text-muted-foreground" />
        ) : (
          <FileText className="h-4 w-4 text-muted-foreground" />
        )}
        <span
          className={`text-sm ${
            lesson.isFreePreview && lesson.contentType === ContentType.VIDEO
              ? 'cursor-pointer text-[#af5bf7] underline'
              : ''
          }`}
        >
          {lesson.title}
        </span>
      </div>
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        {lesson.isFreePreview && lesson.contentType === ContentType.VIDEO && (
          <VideoModal
            open={isPreviewOpen}
            onOpenChange={setPreviewOpen}
            trigger={
              <button
                type="button"
                className="cursor-pointer text-[#af5bf7] text-xs underline transition-colors hover:text-[#9d4de8]"
              >
                Preview
              </button>
            }
            title="Lesson Preview"
            description={lesson.title}
            animationStyle="from-center"
          >
            {isVideoLoading ? (
              <div className="flex h-full items-center justify-center">
                <LoaderOverlay />
              </div>
            ) : (
              <VideoPlayer
                playbackId={videoData?.playbackId}
                playbackToken={videoData?.tokens?.playback.token}
                thumbnailToken={videoData?.tokens?.thumbnail.token}
                title={lesson.title}
                autoPlay
                muted
                style={{
                  width: '100%',
                  height: '100%',
                }}
              />
            )}
          </VideoModal>
        )}
        <div className="flex items-center gap-1">
          <span>{formatDuration(lesson.durationSeconds ?? 0)}</span>
        </div>
      </div>
    </div>
  );
};
