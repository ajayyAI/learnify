'use client';

import { DeleteConfirmationDialog } from '@/components/global/delete-dialog';
import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  Bold,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  GripVertical,
  ListIcon,
  ListOrdered,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type React from 'react';
import { memo, useState } from 'react';
import { z } from 'zod';
import { ResourceEditor } from '../resource-editor';
import { SortableItem } from '../sortable-item';
import type { Chapter, Lesson } from '../types';

const LessonSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(100, 'Title must be 100 characters or less'),
  description: z
    .string()
    .max(500, 'Description must be 500 characters or less')
    .optional(),
});

interface LessonItemProps {
  chapter: Chapter;
  lesson: Lesson;
  lessonIndex: number;
  onToggle: (chapterId: string, lessonId: string) => void;
  onUpdate: (
    chapterId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => void;
  onDelete: (chapterId: string, lessonId: string) => void;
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
  onToggleExpand: (chapterId: string, lessonId: string) => void;
}

/**
 * Main lesson component that delegates to sub-components based on state.
 */
export const LessonItem = memo(function LessonItem(props: LessonItemProps) {
  const { lesson } = props;

  if (lesson.state === 'edit') return <LessonEdit {...props} />;
  if (lesson.state === 'content-select')
    return <LessonContentSelect {...props} />;
  if (lesson.state === 'description') return <LessonDescription {...props} />;
  if (lesson.state === 'resources') return <LessonResources {...props} />;
  return <LessonView {...props} />;
});

/**
 * View mode for displaying lesson details.
 */
const LessonView = memo(function LessonView({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onDelete,
  onSelectContent,
  onLessonDescription,
  onLessonResources,
  onToggleExpand,
}: LessonItemProps) {
  const renderDropdownToggle = () => (
    <Button
      variant="ghost"
      size="sm"
      className="ml-2 border border-white/10 p-1"
      onClick={() => onToggleExpand(chapter.id, lesson.id)}
      aria-label={
        lesson.isExpanded ? 'Collapse lesson details' : 'Expand lesson details'
      }
    >
      {lesson.isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
    </Button>
  );

  return (
    <SortableItem id={`lesson-${lesson.id}`} type="lesson">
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
            <div className="ml-2 flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={() => onToggle(chapter.id, lesson.id)}
              >
                <Pencil className="h-2 w-2 text-muted-foreground" />
                <span className="sr-only">Edit lesson</span>
              </Button>
              <DeleteConfirmationDialog
                title="Delete Lesson"
                description="Are you sure you want to delete this lesson? This action cannot be undone."
                onConfirm={() => onDelete(chapter.id, lesson.id)}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span className="sr-only">Delete lesson</span>
                  </Button>
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="border border-white/10"
              onClick={() => onSelectContent(chapter.id, lesson.id)}
            >
              <Plus size={16} className="mr-1" />
              Content
            </Button>
            {renderDropdownToggle()}
          </div>
        </div>
        {lesson.isExpanded && (
          <div className="border-t p-3">
            <div className="flex flex-col items-start gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-auto border border-white/10 px-2"
                onClick={() => onLessonDescription(chapter.id, lesson.id)}
              >
                <Pencil size={14} className="mr-1" />
                Edit Description
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-auto border border-white/10 px-2"
                onClick={() => onLessonResources(chapter.id, lesson.id)}
              >
                <Plus size={14} className="mr-1" />
                {lesson.resources.length > 0
                  ? 'Edit Resources'
                  : 'Add Resources'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </SortableItem>
  );
});

/**
 * Edit mode for modifying lesson title.
 */
const LessonEdit = memo(function LessonEdit({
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
    <SortableItem id={`lesson-${lesson.id}`} type="lesson">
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
              <X size={16} className="mr-1" />
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              disabled={!!titleError}
            >
              <Check size={16} className="mr-1" />
              Save
            </Button>
          </div>
        </div>
      </div>
    </SortableItem>
  );
});

/**
 * Content selection mode for choosing lesson content type.
 */
const LessonContentSelect = memo(function LessonContentSelect({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const handleContentTypeSelect = (contentType: ContentType) => {
    onUpdate(chapter.id, lesson.id, { contentType, state: 'view' });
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
    <SortableItem id={`lesson-${lesson.id}`} type="lesson">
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
            <X size={16} className="mr-1" />
            Cancel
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
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-md bg-muted">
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
 * Description editing mode for lesson.
 */
const LessonDescription = memo(function LessonDescription({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onLessonDescriptionSave,
}: LessonItemProps) {
  const [description, setDescription] = useState(lesson.description);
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
    onLessonDescriptionSave(chapter.id, lesson.id, description || '');
  };

  return (
    <SortableItem id={`lesson-${lesson.id}`} type="lesson">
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
              <X size={16} className="mr-1" />
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              disabled={!!descriptionError}
            >
              <Check size={16} className="mr-1" />
              Save
            </Button>
          </div>
        </div>
      </div>
    </SortableItem>
  );
});

/**
 * Resources editing mode for lesson.
 */
const LessonResources = memo(function LessonResources({
  chapter,
  lesson,
  lessonIndex,
  onLessonResourcesSave,
  onToggle,
}: LessonItemProps) {
  return (
    <SortableItem id={`lesson-${lesson.id}`} type="lesson">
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
          />
        </div>
      </div>
    </SortableItem>
  );
});
