'use client';

import { CheckCircle2, GripVertical } from 'lucide-react';
import { memo } from 'react';
import { ResourceEditor } from '../resource-editor';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

export const LessonResources = memo(function LessonResources({
  chapter,
  lesson,
  lessonIndex,
  onLessonResourcesSave,
  onToggle,
}: LessonItemProps) {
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
        </div>
        <div className="border-t p-4">
          <ResourceEditor
            resources={lesson.resources}
            onSave={(resources) =>
              onLessonResourcesSave(chapter.id, lesson.id, resources)
            }
            onCancel={() => onToggle(chapter.id, lesson.id)}
            lessonId={lesson.id}
          />
        </div>
      </div>
    </SortableItem>
  );
});
