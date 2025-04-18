'use client';

import { useLesson } from '@/hooks/course-lessons';
import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useCallback, useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';
import { VideoStatusDisplay } from './video-status-display';
import { VideoUpload } from './video-upload';

export const VideoContentEditor = memo(function VideoContentEditor({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const [isUploaded, setIsUploaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [assetId, setAssetId] = useState<string | null>(null);

  // Fetch lesson data to check video processing status
  const { data: lessonData } = useLesson(
    lesson.id,
    { includeMedia: true },
    { enabled: !!assetId && isProcessing }
  );

  // Check if video is ready
  useEffect(() => {
    if (isProcessing && lessonData?.mediaAsset) {
      const status = lessonData.mediaAsset.status;

      if (status === 'READY') {
        setIsProcessing(false);
        onUpdate(chapter.id, lesson.id, { state: 'view' });
      } else if (status === 'FAILED') {
        setIsProcessing(false);
      }
    }
  }, [lessonData, isProcessing, chapter.id, lesson.id, onUpdate]);

  const handleCancel = useCallback(() => {
    onToggle(chapter.id, lesson.id);
  }, [chapter.id, lesson.id, onToggle]);

  const handleUploadComplete = useCallback((data: { assetId: string }) => {
    setAssetId(data.assetId);
    setIsUploaded(true);
    setIsProcessing(true);

    // Note: We don't transition to view state here
    // Instead, we'll wait for the video to be processed
  }, []);

  // Prevent event propagation to avoid interfering with drag-and-drop functionality
  const stopPropagation = (e: KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  // Render the appropriate content based on state
  const renderContent = () => {
    if (!isUploaded) {
      return (
        <>
          <p className="mb-4 text-muted-foreground text-xs">
            Upload a video file for this lesson. The video will be processed
            automatically.
          </p>
          {/* biome-ignore lint/nursery/noStaticElementInteractions: Prevents dnd-kit activation */}
          <div onKeyDown={stopPropagation}>
            <div className="flex flex-col gap-4">
              <VideoUpload
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                onComplete={handleUploadComplete}
              />
            </div>
          </div>
        </>
      );
    }

    if (lessonData?.mediaAsset?.status === 'FAILED') {
      return (
        <VideoStatusDisplay
          status="failed"
          uploadDate="Just now"
          errorMessage="Processing failed"
          onRetry={() => {
            setIsUploaded(false);
            setIsProcessing(false);
            setAssetId(null);
          }}
        />
      );
    }

    return <VideoStatusDisplay status="processing" uploadDate="Just now" />;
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
            {renderContent()}
          </div>
        </div>
      </div>
    </SortableItem>
  );
});
