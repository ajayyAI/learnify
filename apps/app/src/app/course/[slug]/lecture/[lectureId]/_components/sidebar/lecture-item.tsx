'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import { cn } from '@learnify/design-system/lib/utils';
import type { ContentType, Resource } from '@learnify/types';
import { Download, FileText, PlayCircle } from 'lucide-react';
import { memo } from 'react';

type Lesson = {
  id: string;
  title: string;
  description?: string | null;
  displayOrder?: number;
  durationSeconds?: number | null;
  contentType: ContentType;
  isFreePreview: boolean;
  resources?: Readonly<Resource>[];
};

interface LectureItemProps {
  lesson: Lesson;
  lessonNumber: number;
  active: boolean;
  onLectureChange: (lectureId: string) => void;
  onToggleCompleted?: (lectureId: string, completed: boolean) => void;
}

export const LectureItem = memo(
  ({ lesson, lessonNumber, active, onLectureChange }: LectureItemProps) => {
    const leftIcon =
      lesson.contentType === 'VIDEO' ? (
        <PlayCircle
          className={cn(
            'h-4 w-4',
            'text-muted-foreground',
            'transition-colors duration-150'
          )}
          aria-hidden="true"
        />
      ) : (
        <FileText
          className={cn(
            'h-4 w-4',
            'text-muted-foreground',
            'transition-colors duration-150'
          )}
          aria-hidden="true"
        />
      );

    const { toggleLectureCompleted, completedLectures } = useLectureStore();

    const downloadIcon = lesson.resources && lesson.resources.length > 0 && (
      <DropDown
        title="Download Resources"
        trigger={
          <Button
            asChild
            variant="ghost"
            className="p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            aria-label="Download resources"
            onClick={(e) => e.stopPropagation()}
          >
            <span>
              <Download className="h-4 w-4 text-muted-foreground" />
            </span>
          </Button>
        }
      >
        <ul className="flex flex-col space-y-1">
          {lesson.resources.map((resource, index) => (
            <li key={index}>
              <a
                href={resource.title}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 text-sm hover:underline"
                aria-label={`Download resource: ${resource.title}`}
                onClick={(e) => e.stopPropagation()}
              >
                {resource.title}
              </a>
            </li>
          ))}
        </ul>
      </DropDown>
    );

    const handleToggle = () => {
      toggleLectureCompleted(lesson.id);
    };

    return (
      <Button
        variant={active ? 'secondary' : 'ghost'}
        className={cn(
          'flex h-14 w-full justify-between rounded-none px-6 transition-colors focus:outline-none focus-visible:ring-0',
          active
            ? 'bg-gray-300/30 hover:bg-gray-300/30'
            : 'bg-muted/10 hover:bg-gray-300/30',
          'group cursor-pointer select-none'
        )}
        onClick={() => onLectureChange(lesson.id)}
        aria-current={active ? 'true' : 'false'}
        asChild
      >
        <div className="flex w-full items-center justify-between">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'cursor-pointer select-none font-semibold text-sm',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
                aria-hidden="true"
              >
                {lessonNumber}.
              </span>
              <span
                className={cn(
                  'cursor-pointer select-none truncate font-medium text-sm',
                  active ? 'text-primary' : 'text-foreground'
                )}
              >
                {lesson.title}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              {leftIcon}
              <span className="text-muted-foreground text-xs">
                {formatDuration(lesson.durationSeconds ?? 0)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {downloadIcon}
            <Checkbox
              checked={completedLectures.includes(lesson.id)}
              onCheckedChange={handleToggle}
              onClick={(e) => e.stopPropagation()}
              aria-label={
                completedLectures.includes(lesson.id)
                  ? 'Mark as incomplete'
                  : 'Mark as complete'
              }
              className="h-4 w-4 cursor-pointer focus-visible:ring-2 focus-visible:ring-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:hover:bg-primary/80"
            />
          </div>
        </div>
      </Button>
    );
  }
);
