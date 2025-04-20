'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo } from 'react';
import { ResourceEditor } from '../resource-editor';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

export const LessonResources = memo(function LessonResources({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
}: LessonItemProps) {
  const handleCancelClick = () => {
    onToggle(chapter.id, lesson.id);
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

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelClick}
              className="border border-white/10"
            >
              <X size={16} className="mr-1" /> Cancel
            </Button>
          </div>
        </div>
        <div className="border-t p-4">
          <ResourceEditor
            resources={lesson.resources || []}
            lessonId={lesson.id}
            onCancel={handleCancelClick}
          />
        </div>
      </div>
    </SortableItem>
  );
});
