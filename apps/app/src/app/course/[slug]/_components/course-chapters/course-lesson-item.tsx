'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { VideoPlayer } from '@/components/global/video-player';
import { LoaderOverlay } from '@/components/global/video-player/loader-overlay';
import { useLessonVideoPreviewData } from '@/hooks/assets';
import { formatTime } from '@/lib/utils';
import type { LessonWithDuration } from '@/lib/utils';
import { ContentType } from '@learnify/types';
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
          <GlassModal
            open={isPreviewOpen}
            onOpenChange={setPreviewOpen}
            trigger={
              <button
                type="button"
                className="cursor-pointer text-[#af5bf7] text-xs underline"
              >
                Preview
              </button>
            }
            title="Lesson Preview"
            description={lesson.title}
            className="p-4 sm:p-6 md:max-w-3xl md:p-8 lg:max-w-4xl lg:p-10"
          >
            <div
              style={{
                width: '100%',
                paddingTop: '56.25%',
                position: 'relative',
              }}
            >
              {isVideoLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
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
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                  }}
                />
              )}
            </div>
          </GlassModal>
        )}
        {lesson.durationSeconds != null && lesson.durationSeconds > 0 && (
          <div className="flex items-center gap-1">
            <span>{formatTime(lesson.durationSeconds)}</span>
          </div>
        )}
      </div>
    </div>
  );
};
