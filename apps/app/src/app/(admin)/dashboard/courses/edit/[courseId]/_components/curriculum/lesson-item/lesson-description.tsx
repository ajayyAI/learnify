'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Button } from '@learnify/design-system/components/ui/button';
import { Check, CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useState } from 'react';
import type * as React from 'react';
import { z } from 'zod';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

const LessonSchema = z.object({
  description: z.string().optional(),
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

  const handleDescriptionChange = (value: string) => {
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

  const stopPropagation = (e: React.KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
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
          <div className="mb-2 font-medium text-xs">Lesson Description</div>
          {/* biome-ignore lint/nursery/noStaticElementInteractions: <explanation> */}
          <div onKeyDown={stopPropagation}>
            <RichTextEditor
              id={`lesson-description-editor-${lesson.id}`}
              value={description}
              onChange={handleDescriptionChange}
              error={descriptionError || undefined}
              placeholder="Enter lesson description..."
            />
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
