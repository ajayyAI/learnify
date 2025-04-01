'use client';

import { DeleteConfirmationDialog } from '@/components/global/delete-dialog';
import type { ContentType } from '@/types';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type React from 'react';
import { memo, useState } from 'react';
import { z } from 'zod';
import { HoverAddButton } from '../hover-add-button';
import { LessonItem } from '../lesson-item';
import { SortableItem } from '../sortable-item';
import type { Chapter, Lesson } from '../types';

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
    <SortableItem id={`chapter-${chapter.id}`} type="chapter">
      <Card className="mb-2 overflow-visible rounded-md border bg-background">
        {chapter.isEditing ? (
          <div className="border-b bg-muted p-4">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex cursor-move items-center">
                  <GripVertical size={16} className="text-muted-foreground" />
                </div>
                <FileText size={16} className="text-muted-foreground" />
                <span
                  id={`chapter-label-${chapter.id}`}
                  className="font-medium text-sm"
                >
                  {`Chapter ${chapterIndex + 1}: `}
                </span>
                <div className="flex flex-grow flex-col">
                  <Input
                    aria-labelledby={`chapter-label-${chapter.id}`}
                    value={title}
                    onChange={handleTitleChange}
                    className="h-8 border border-white/10 text-sm"
                    autoFocus
                    maxLength={100}
                    aria-invalid={!!titleError}
                    onKeyDown={(e) => e.stopPropagation()}
                    aria-describedby={
                      titleError ? `title-error-${chapter.id}` : undefined
                    }
                    placeholder="Enter chapter title"
                  />
                  {titleError && (
                    <p
                      id={`title-error-${chapter.id}`}
                      className="mt-1 text-red-500 text-xs"
                    >
                      {titleError}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancel}
                  className="border border-white/10"
                >
                  <X size={16} className="mr-1" />
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleSave}
                  disabled={!!titleError || !!descriptionError}
                >
                  <Check size={16} className="mr-1" />
                  Save
                </Button>
              </div>
            </div>
            <div className="flex flex-col">
              <label
                htmlFor={`chapter-description-${chapter.id}`}
                className="mb-1 font-medium text-sm"
              >
                What will students be able to do at the end of this chapter?
              </label>
              <Input
                id={`chapter-description-${chapter.id}`}
                value={description}
                onChange={handleDescriptionChange}
                className="w-full border border-white/10"
                maxLength={250}
                aria-invalid={!!descriptionError}
                aria-describedby={
                  descriptionError
                    ? `description-error-${chapter.id}`
                    : undefined
                }
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Enter chapter description"
              />
              {descriptionError && (
                <p
                  id={`description-error-${chapter.id}`}
                  className="mt-1 text-red-500 text-xs"
                >
                  {descriptionError}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="relative flex items-center justify-between border-b bg-muted p-4">
            <div className="flex items-center gap-2">
              <div className="flex cursor-move items-center">
                <GripVertical size={16} className="text-muted-foreground" />
              </div>
              <FileText size={16} className="text-muted-foreground" />
              <span className="font-medium text-sm">{`Chapter ${chapterIndex + 1}: `}</span>
              <span className="text-sm">{chapter.title}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onUpdate(chapter.id, { isEditing: true })}
              >
                <Pencil className="h-3 w-3 text-muted-foreground" />
                <span className="sr-only">Edit chapter</span>
              </Button>
              <DeleteConfirmationDialog
                title="Delete Chapter"
                description="Are you sure you want to delete this chapter? This action cannot be undone and will remove all lessons within this chapter."
                onConfirm={() => onDelete(chapter.id)}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete chapter</span>
                  </Button>
                }
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={toggleExpand}
              >
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="sr-only">
                  {isExpanded ? 'Collapse chapter' : 'Expand chapter'}
                </span>
              </Button>
            </div>
          </div>
        )}
        {isExpanded && (
          <div className="p-2">
            <SortableContext
              items={chapter.lessons.map((lesson) => `lesson-${lesson.id}`)}
              strategy={verticalListSortingStrategy}
            >
              {chapter.lessons.map((lesson, lessonIndex) => (
                <div key={lesson.id} className="relative px-4">
                  <LessonItem
                    chapter={chapter}
                    lesson={lesson}
                    lessonIndex={lessonIndex}
                    onToggle={onToggleLesson}
                    onUpdate={onUpdateLesson}
                    onDelete={onDeleteLesson}
                    onSelectContent={onSelectContent}
                    onLessonDescription={onLessonDescription}
                    onLessonResources={onLessonResources}
                    onLessonDescriptionSave={onLessonDescriptionSave}
                    onLessonResourcesSave={onLessonResourcesSave}
                    onToggleExpand={onToggleLessonExpand}
                  />
                  {lessonIndex < chapter.lessons.length - 1 && (
                    <HoverAddButton
                      onClick={() => onAddLesson(chapter.id, lesson.id)}
                      type="lesson"
                    />
                  )}
                </div>
              ))}
            </SortableContext>
            {chapter.lessons.length === 0 && (
              <div className="flex justify-center py-4 text-muted-foreground text-sm">
                No lessons yet. Add your first lesson below.
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              className="my-2 ml-4"
              onClick={() => onAddLesson(chapter.id)}
            >
              <Plus size={16} className="mr-1" />
              Add Lesson
            </Button>
          </div>
        )}
      </Card>
    </SortableItem>
  );
});
