'use client';

import { DeleteConfirmationDialog } from '@/components/global/delete-dialog';
import { Button } from '@learnify/design-system/components/ui/button';
import { Switch } from '@learnify/design-system/components/ui/switch';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { memo } from 'react';
import { SortableItem } from '../sortable-item';
import type { LessonItemProps } from '../types';

export const LessonView = memo(function LessonView({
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
              <Plus size={16} className="mr-1" /> Content
            </Button>
            {renderDropdownToggle()}
          </div>
        </div>
        {lesson.isExpanded && (
          <div className="border-t p-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col items-start gap-2 md:flex-row md:items-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="border border-white/10 px-2"
                  onClick={() => onLessonDescription(chapter.id, lesson.id)}
                >
                  <Pencil size={14} className="mr-1" /> Edit Description
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="border border-white/10 px-2"
                  onClick={() => onLessonResources(chapter.id, lesson.id)}
                >
                  <Plus size={14} className="mr-1" />
                  {lesson.resources.length > 0
                    ? 'Edit Resources'
                    : 'Add Resources'}
                </Button>
              </div>
              <div className="mt-2 flex items-center gap-2 md:mt-0">
                <Switch
                  id={`preview-toggle-${lesson.id}`}
                  checked={lesson.isFreePreview}
                  onCheckedChange={(checked) =>
                    onToggle(chapter.id, lesson.id, { isFreePreview: checked })
                  }
                />
                <label
                  htmlFor={`preview-toggle-${lesson.id}`}
                  className="cursor-pointer font-medium text-sm"
                >
                  Free Preview
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </SortableItem>
  );
});
