import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import { Check, GripVertical, X } from 'lucide-react';
import type React from 'react';

interface ChapterEditFormProps {
  title: string;
  description: string;
  titleError: string | null;
  descriptionError: string | null;
  onTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDescriptionChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => void;
  onCancel: () => void;
  chapterId: string;
  chapterIndex: number;
}

export function ChapterEditForm({
  title,
  description,
  titleError,
  descriptionError,
  onTitleChange,
  onDescriptionChange,
  onSave,
  onCancel,
  chapterId,
  chapterIndex,
}: ChapterEditFormProps) {
  return (
    <div className="border-b bg-muted p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex cursor-move items-center">
            <GripVertical size={16} className="text-muted-foreground" />
          </div>
          <span
            id={`chapter-label-${chapterId}`}
            className="font-medium text-sm"
          >
            {`Chapter ${chapterIndex + 1}: `}
          </span>
          <div className="flex flex-grow flex-col">
            <Input
              aria-labelledby={`chapter-label-${chapterId}`}
              value={title}
              onChange={onTitleChange}
              className="h-8 border border-white/10 text-sm"
              autoFocus
              maxLength={100}
              aria-invalid={!!titleError}
              onKeyDown={(e) => e.stopPropagation()}
              aria-describedby={
                titleError ? `title-error-${chapterId}` : undefined
              }
              placeholder="Enter chapter title"
            />
            {titleError && (
              <p
                id={`title-error-${chapterId}`}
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
            onClick={onCancel}
            className="border border-white/10"
          >
            <X size={16} className="mr-1" />
            Cancel
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={onSave}
            disabled={!!titleError || !!descriptionError}
          >
            <Check size={16} className="mr-1" />
            Save
          </Button>
        </div>
      </div>
      <div className="flex flex-col">
        <label
          htmlFor={`chapter-description-${chapterId}`}
          className="mb-1 font-medium text-sm"
        >
          What will students be able to do at the end of this chapter?
        </label>
        <Input
          id={`chapter-description-${chapterId}`}
          value={description}
          onChange={onDescriptionChange}
          className="w-full border border-white/10"
          maxLength={250}
          aria-invalid={!!descriptionError}
          aria-describedby={
            descriptionError ? `description-error-${chapterId}` : undefined
          }
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="Enter chapter description"
        />
        {descriptionError && (
          <p
            id={`description-error-${chapterId}`}
            className="mt-1 text-red-500 text-xs"
          >
            {descriptionError}
          </p>
        )}
      </div>
    </div>
  );
}
