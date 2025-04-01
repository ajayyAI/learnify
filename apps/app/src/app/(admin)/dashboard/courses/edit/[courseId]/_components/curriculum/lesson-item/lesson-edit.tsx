'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import { Check, CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useState } from 'react';
import type * as React from 'react';
import { z } from 'zod';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

const LessonSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(100, 'Title must be 100 characters or less'),
});

export const LessonEdit = memo(function LessonEdit({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const [title, setTitle] = useState(lesson.title);
  const [titleError, setTitleError] = useState<string | null>(null);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);
    const result = LessonSchema.shape.title.safeParse(value);
    setTitleError(result.success ? null : result.error.errors[0].message);
  };

  const handleSave = () => {
    const result = LessonSchema.shape.title.safeParse(title);
    if (!result.success) {
      setTitleError(result.error.errors[0].message);
      return;
    }
    onUpdate(chapter.id, lesson.id, { title, state: 'view' });
  };

  return (
    <SortableItem id={`lesson-${lesson.id}`}>
      <div className="my-2 overflow-hidden rounded-md border bg-background">
        <div className="flex items-center justify-between p-2">
          <div className="flex flex-grow items-center">
            <div
              className="mr-1 flex cursor-move items-center"
              aria-label="Drag to reorder"
            >
              <GripVertical size={16} className="text-muted-foreground" />
            </div>
            <CheckCircle2 size={16} className="mr-2 text-muted-foreground" />
            <span
              id={`lesson-label-${lesson.id}`}
              className="font-medium text-sm"
            >{`Lesson ${lessonIndex + 1}: `}</span>
            <div className="flex flex-grow flex-col">
              <Input
                aria-labelledby={`lesson-label-${lesson.id}`}
                value={title}
                onChange={handleTitleChange}
                onKeyDown={(e) => e.stopPropagation()}
                className="h-8 text-sm"
                autoFocus
                maxLength={100}
                aria-invalid={!!titleError}
                aria-describedby={
                  titleError ? `title-error-${lesson.id}` : undefined
                }
                placeholder="Enter lesson title"
              />
              {titleError && (
                <p
                  id={`title-error-${lesson.id}`}
                  className="mt-1 text-red-500 text-xs"
                >
                  {titleError}
                </p>
              )}
            </div>
          </div>
          <div className="ml-2 flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggle(chapter.id, lesson.id)}
              className="border border-white/10"
            >
              <X size={16} className="mr-1" /> Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              disabled={!!titleError}
            >
              <Check size={16} className="mr-1" /> Save
            </Button>
          </div>
        </div>
      </div>
    </SortableItem>
  );
});
