'use client';

import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, FileText, GripVertical, X } from 'lucide-react';
import { memo } from 'react';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';
import { DocumentContentEditor } from './document-content-editor';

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
            Select the main type of content. Files and links can be added as
            resources.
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

export const LessonContent = memo(function LessonContent(
  props: LessonItemProps
) {
  if (
    props.lesson.state === 'document-edit' ||
    (props.lesson.contentType === ContentType.DOCUMENT &&
      props.lesson.state === 'content-edit')
  ) {
    return <DocumentContentEditor {...props} />;
  }

  return <LessonContentSelect {...props} />;
});
