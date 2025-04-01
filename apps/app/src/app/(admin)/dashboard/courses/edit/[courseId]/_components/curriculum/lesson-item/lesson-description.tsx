'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  Bold,
  Check,
  CheckCircle2,
  GripVertical,
  ListIcon,
  ListOrdered,
  X,
} from 'lucide-react';
import { memo, useState } from 'react';
import type * as React from 'react';
import { z } from 'zod';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

const LessonSchema = z.object({
  description: z
    .string()
    .max(500, 'Description must be 500 characters or less')
    .optional(),
});

export const LessonDescription = memo(function LessonDescription({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onLessonDescriptionSave,
}: LessonItemProps) {
  const [description, setDescription] = useState(lesson.description || '');
  const [descriptionError, setDescriptionError] = useState<string | null>(null);

  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = e.target.value;
    setDescription(value);
    const result = LessonSchema.shape.description.safeParse(value);
    setDescriptionError(result.success ? null : result.error.errors[0].message);
  };

  const handleSave = () => {
    const result = LessonSchema.shape.description.safeParse(description);
    if (!result.success) {
      setDescriptionError(result.error.errors[0].message);
      return;
    }
    onLessonDescriptionSave(chapter.id, lesson.id, description);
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
        </div>
        <div className="border-t p-4">
          <div className="mb-1 font-medium text-sm">Lesson Description</div>
          <div className="mb-2 flex">
            <Button variant="outline" size="sm" className="mr-1">
              <Bold className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="mr-1">
              <ListOrdered className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="mr-1">
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
          <Textarea
            value={description}
            onChange={handleDescriptionChange}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="Add a description. Include what students will be able to do after completing the lesson."
            className="min-h-[100px]"
            maxLength={500}
            aria-invalid={!!descriptionError}
            aria-describedby={
              descriptionError ? `description-error-${lesson.id}` : undefined
            }
          />
          {descriptionError && (
            <p
              id={`description-error-${lesson.id}`}
              className="mt-1 text-red-500 text-xs"
            >
              {descriptionError}
            </p>
          )}
          <div className="mt-1 text-right text-muted-foreground text-sm">
            {description?.length || 0}/500
          </div>
          <div className="mt-4 flex justify-end gap-2">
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
              disabled={!!descriptionError}
            >
              <Check size={16} className="mr-1" /> Save
            </Button>
          </div>
        </div>
      </div>
    </SortableItem>
  );
});
