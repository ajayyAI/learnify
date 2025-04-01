'use client';

import type { ContentType } from '@/types';
import { Card } from '@learnify/design-system/components/ui/card';
import { memo, useState } from 'react';
import type * as React from 'react';
import { z } from 'zod';
import { SortableItem } from '../sortable-item';
import type { Chapter, Lesson } from '../types';
import { ChapterEditForm } from './chapter-edit-form';
import { ChapterView } from './chapter-view';
import { LessonList } from './lesson-list';

const ChapterSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(100, 'Title must be 100 characters or less'),
  description: z
    .string()
    .max(250, 'Description must be 250 characters or less')
    .optional(),
});

interface ChapterItemProps {
  chapter: Chapter;
  chapterIndex: number;
  onUpdate: (id: string, updates: Partial<Chapter>) => void;
  onDelete: (id: string) => void;
  onAddLesson: (chapterId: string, afterLessonId?: string) => void;
  onUpdateLesson: (
    chapterId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => void;
  onDeleteLesson: (chapterId: string, lessonId: string) => void;
  onToggleLesson: (chapterId: string, lessonId: string) => void;
  onSelectContent: (
    chapterId: string,
    lessonId: string,
    contentType?: ContentType
  ) => void;
  onLessonDescription: (chapterId: string, lessonId: string) => void;
  onLessonResources: (chapterId: string, lessonId: string) => void;
  onLessonDescriptionSave: (
    chapterId: string,
    lessonId: string,
    description: string
  ) => void;
  onLessonResourcesSave: (
    chapterId: string,
    lessonId: string,
    resources: Lesson['resources']
  ) => void;
  onToggleLessonExpand: (chapterId: string, lessonId: string) => void;
  onCancel: (id: string) => void;
  isDragging: boolean;
}

export const ChapterItem = memo(function ChapterItem({
  chapter,
  chapterIndex,
  onUpdate,
  onDelete,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onToggleLesson,
  onSelectContent,
  onLessonDescription,
  onLessonResources,
  onLessonDescriptionSave,
  onLessonResourcesSave,
  onToggleLessonExpand,
  onCancel,
  isDragging,
}: ChapterItemProps) {
  const [title, setTitle] = useState(chapter.title);
  const [description, setDescription] = useState(chapter.description);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);
    const result = ChapterSchema.shape.title.safeParse(value);
    setTitleError(result.success ? null : result.error.errors[0].message);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDescription(value);
    const result = ChapterSchema.shape.description.safeParse(value);
    setDescriptionError(result.success ? null : result.error.errors[0].message);
  };

  const handleSave = () => {
    const result = ChapterSchema.safeParse({ title, description });
    if (!result.success) {
      result.error.errors.forEach((err) => {
        if (err.path[0] === 'title') setTitleError(err.message);
        if (err.path[0] === 'description') setDescriptionError(err.message);
      });
      return;
    }
    onUpdate(chapter.id, { title, description, isEditing: false });
  };

  const handleCancel = () => {
    if (chapter.isEditing) {
      onCancel(chapter.id);
    } else {
      onUpdate(chapter.id, { isEditing: true });
    }
  };

  const toggleExpand = () => setIsExpanded(!isExpanded);

  return (
    <SortableItem id={`chapter-${chapter.id}`}>
      <Card className="mb-2 overflow-visible rounded-md border bg-background">
        {chapter.isEditing ? (
          <ChapterEditForm
            title={title}
            description={description || ''}
            titleError={titleError}
            descriptionError={descriptionError}
            onTitleChange={handleTitleChange}
            onDescriptionChange={handleDescriptionChange}
            onSave={handleSave}
            onCancel={handleCancel}
            chapterId={chapter.id}
            chapterIndex={chapterIndex}
          />
        ) : (
          <ChapterView
            chapter={chapter}
            chapterIndex={chapterIndex}
            onEdit={() => onUpdate(chapter.id, { isEditing: true })}
            onDelete={() => onDelete(chapter.id)}
            isExpanded={isExpanded}
            onToggleExpand={toggleExpand}
          />
        )}
        {isExpanded && (
          <LessonList
            chapter={chapter}
            onAddLesson={onAddLesson}
            onUpdateLesson={onUpdateLesson}
            onDeleteLesson={onDeleteLesson}
            onToggleLesson={onToggleLesson}
            onSelectContent={onSelectContent}
            onLessonDescription={onLessonDescription}
            onLessonResources={onLessonResources}
            onLessonDescriptionSave={onLessonDescriptionSave}
            onLessonResourcesSave={onLessonResourcesSave}
            onToggleLessonExpand={onToggleLessonExpand}
            isDragging={isDragging}
          />
        )}
      </Card>
    </SortableItem>
  );
});
