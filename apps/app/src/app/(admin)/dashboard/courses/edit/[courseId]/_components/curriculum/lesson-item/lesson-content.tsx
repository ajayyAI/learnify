'use client';

import { useLesson } from '@/hooks/course-lessons';
import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { CheckCircle2, FileText, GripVertical, X } from 'lucide-react';
import { memo, useState } from 'react';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';
import { ContentListing } from './content-listing';
import { DocumentContentEditor } from './document-content-editor';
import { VideoContentEditor } from './video-content-editor';

/**
 * Component for selecting content type when creating a new lesson
 */
export const LessonContentSelect = memo(function LessonContentSelect({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const handleContentTypeSelect = (contentType: ContentType) => {
    if (contentType === ContentType.DOCUMENT) {
      onUpdate(chapter.id, lesson.id, { contentType, state: 'document-edit' });
    } else if (contentType === ContentType.VIDEO) {
      onUpdate(chapter.id, lesson.id, { contentType, state: 'content-edit' });
    } else {
      onUpdate(chapter.id, lesson.id, { contentType, state: 'view' });
    }
  };

  const getContentTypeIcon = (contentType: ContentType) => {
    switch (contentType) {
      case ContentType.VIDEO:
        return (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted-foreground/30">
            <span className="text-foreground">▶</span>
          </div>
        );
      case ContentType.DOCUMENT:
        return <FileText size={24} className="text-muted-foreground" />;
      default:
        return null;
    }
  };

  return (
    <SortableItem id={`lesson-${lesson.id}`}>
      <div className="my-2 overflow-hidden rounded-md border bg-background">
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center">
            <div
              className="mr-1 flex cursor-move items-center"
              aria-label="Drag to reorder"
            >
              <GripVertical size={16} className="text-muted-foreground" />
            </div>
            <CheckCircle2 size={16} className="mr-2 text-muted-foreground" />
            <span className="font-medium text-sm">{`Lesson ${lessonIndex + 1}: `}</span>
            <span className="ml-1 text-sm">{lesson.title}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="border border-white/10"
            onClick={() => onToggle(chapter.id, lesson.id)}
          >
            <X size={16} className="mr-1" /> Cancel
          </Button>
        </div>
        <div className="border-t p-3">
          <p className="mb-4 text-muted-foreground text-sm">
            Select the main type of content.
          </p>
          <div className="grid grid-cols-2 gap-4">
            {Object.values(ContentType).map((contentType) => (
              <button
                key={contentType}
                type="button"
                className="flex cursor-pointer flex-col items-center justify-center rounded-md border p-4 hover:bg-muted focus:bg-muted/70 focus:outline-none focus:ring-2 focus:ring-primary/50"
                onClick={() => handleContentTypeSelect(contentType)}
                aria-label={`Select ${contentType} content`}
              >
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-md border border-white/10 bg-muted">
                  {getContentTypeIcon(contentType)}
                </div>
                <span className="text-center text-sm">{contentType}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </SortableItem>
  );
});

/**
 * Main component for managing lesson content
 * Handles different states: content selection, content editing, and content viewing
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: This component handles multiple states and conditions
export const LessonContent = memo(function LessonContent(
  props: LessonItemProps
) {
  const { lesson, chapter, onUpdate, onToggle } = props;
  const [isEditing, setIsEditing] = useState(false);

  // Fetch lesson data with media asset details
  const { data: lessonData, isLoading } = useLesson(lesson.id, {
    includeMedia: true,
  });

  // Check if document content exists
  const hasDocumentContent =
    lesson.contentType === ContentType.DOCUMENT &&
    lesson.content &&
    typeof lesson.content === 'object' &&
    'format' in lesson.content &&
    'body' in lesson.content;

  // Check if video content exists
  const hasVideoContent =
    lesson.contentType === ContentType.VIDEO &&
    (lesson.mediaAssetId || lessonData?.mediaAsset);

  // Handle edit button click
  const handleEdit = () => {
    if (lesson.contentType === ContentType.DOCUMENT) {
      onUpdate(chapter.id, lesson.id, { state: 'document-edit' });
    } else if (lesson.contentType === ContentType.VIDEO) {
      setIsEditing(true);
      onUpdate(chapter.id, lesson.id, { state: 'content-edit' });
    }
  };

  // Handle replace button click
  const handleReplace = () => {
    if (lesson.contentType === ContentType.DOCUMENT) {
      onUpdate(chapter.id, lesson.id, {
        contentType: ContentType.VIDEO,
        state: 'content-edit',
      });
    } else if (lesson.contentType === ContentType.VIDEO) {
      onUpdate(chapter.id, lesson.id, {
        contentType: ContentType.DOCUMENT,
        state: 'document-edit',
      });
    }
  };

  // If in document edit mode
  if (lesson.state === 'document-edit') {
    return <DocumentContentEditor {...props} />;
  }

  // If in video edit mode or editing video
  if (
    lesson.contentType === ContentType.VIDEO &&
    (lesson.state === 'content-edit' || isEditing)
  ) {
    return <VideoContentEditor {...props} />;
  }

  // If in content selection mode
  if (lesson.state === 'content-select') {
    if (isLoading) {
      return (
        <SortableItem id={`lesson-${lesson.id}`}>
          <div className="my-2 overflow-hidden rounded-md border bg-background">
            <div className="flex items-center justify-between p-2">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-8" />
            </div>
            <div className="border-t p-3">
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-32 w-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-8 w-24" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SortableItem>
      );
    }
    // If content already exists, show content listing
    if (hasDocumentContent || hasVideoContent) {
      return (
        <SortableItem id={`lesson-${lesson.id}`}>
          <div className="my-2 overflow-hidden rounded-md border bg-background">
            <div className="flex items-center justify-between p-2">
              <div className="flex items-center">
                <div
                  className="mr-1 flex cursor-move items-center"
                  aria-label="Drag to reorder"
                >
                  <GripVertical size={16} className="text-muted-foreground" />
                </div>
                <CheckCircle2
                  size={16}
                  className="mr-2 text-muted-foreground"
                />
                <span className="font-medium text-sm">{`Lesson ${props.lessonIndex + 1}: `}</span>
                <span className="ml-1 text-sm">{lesson.title}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="border border-white/10"
                onClick={() => onToggle(chapter.id, lesson.id)}
              >
                <X size={16} className="mr-1" /> Cancel
              </Button>
            </div>
            <div className="border-t p-3">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-32 w-full" />
                  <div className="flex justify-between">
                    <Skeleton className="h-8 w-24" />
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-16" />
                      <Skeleton className="h-8 w-24" />
                    </div>
                  </div>
                </div>
              ) : (
                <ContentListing
                  contentType={lesson.contentType}
                  content={
                    lesson.contentType === ContentType.DOCUMENT
                      ? lesson.content
                      : null
                  }
                  videoData={
                    lesson.contentType === ContentType.VIDEO &&
                    lessonData?.mediaAsset
                      ? {
                          playbackId:
                            lessonData.mediaAsset.muxPlaybackId || undefined,
                          streamingUrl: '',
                          status: lessonData.mediaAsset.status,
                          duration: lessonData.mediaAsset.duration || 0,
                          createdAt: lessonData.mediaAsset.createdAt,
                          fileName: lessonData.mediaAsset.fileName,
                          lessonId: lesson.id,
                        }
                      : null
                  }
                  onEdit={handleEdit}
                  onReplace={handleReplace}
                  isLoading={isLoading}
                />
              )}
            </div>
          </div>
        </SortableItem>
      );
    }

    // If no content exists, show content selection
    return <LessonContentSelect {...props} />;
  }

  // Default to content selection
  return <LessonContentSelect {...props} />;
});
