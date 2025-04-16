'use client';

import { VideoUpload } from '@/components/global/video-upload';
import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useCallback } from 'react';
import type { KeyboardEvent } from 'react';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

/**
 * VideoContentEditor component for editing video content of a lesson
 * Handles video uploads for lessons
 */
export const VideoContentEditor = memo(function VideoContentEditor({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const handleUploadComplete = useCallback(
    (data: { assetId: string; durationSeconds?: number }) => {
      onUpdate(chapter.id, lesson.id, {
        contentType: ContentType.VIDEO,
        mediaAssetId: data.assetId,
        durationSeconds: data.durationSeconds || 0,
        state: 'view' as const,
      });
    },
    [chapter.id, lesson.id, onUpdate]
  );

  const handleCancel = useCallback(() => {
    onToggle(chapter.id, lesson.id);
  }, [chapter.id, lesson.id, onToggle]);

  const stopPropagation = (e: KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  return (
    <SortableItem id={`lesson-${lesson.id}`}>
      <div className="my-2 overflow-hidden rounded-md border bg-background">
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center">
            <div
              aria-label="Drag to reorder"
              className="mr-1 flex cursor-move items-center"
            >
              <GripVertical className="text-muted-foreground" size={16} />
            </div>
            <CheckCircle2 className="mr-2 text-muted-foreground" size={16} />
            <span className="font-medium text-sm">{`Lesson ${lessonIndex + 1}: `}</span>
            <span className="ml-1 text-sm">{lesson.title}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              className="border border-white/10"
              onClick={handleCancel}
              size="sm"
              variant="ghost"
            >
              <X className="mr-1" size={16} /> Cancel
            </Button>
          </div>
        </div>
        <div className="border-t p-3">
          <div className="mb-3">
            <p className="mb-2 font-medium text-sm">Video Content</p>
            {/* biome-ignore lint/nursery/noStaticElementInteractions: Prevents dnd-kit activation */}
            <div onKeyDown={stopPropagation}>
              <div className="flex flex-col gap-4">
                <VideoUpload
                  lessonId={lesson.id}
                  lessonTitle={lesson.title}
                  onComplete={handleUploadComplete}
                  onCancel={handleCancel}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SortableItem>
  );
});
