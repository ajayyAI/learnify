'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import { LessonAccessStatus } from '@learnify/types/dist/course/watching';
import type {
  LessonSummary,
  ResourceData,
} from '@learnify/types/dist/course/watching';
import { FileText, FolderOpen, Lock, PlayCircle } from 'lucide-react';
import { memo, useCallback } from 'react';

interface LectureItemProps {
  lesson: LessonSummary;
  lessonNumber: number;
  isActive: boolean;
  onClick: (lessonId: string) => void;
  onToggleCompletion?: (lessonId: string) => void;
}

// Component for rendering content type icon
const ContentTypeIcon = ({ contentType }: { contentType: string }) => {
  const iconClasses = cn(
    'duration-150',
    'h-4',
    'text-muted-foreground',
    'transition-colors',
    'w-4'
  );

  const contentTypeLabel =
    contentType === 'VIDEO' ? 'Video Lecture' : 'Document Lecture';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span>
            {contentType === 'VIDEO' ? (
              <PlayCircle className={iconClasses} aria-hidden="true" />
            ) : (
              <FileText className={iconClasses} aria-hidden="true" />
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent side="right" className="text-xs">
          {contentTypeLabel}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Component for rendering resources dropdown
const ResourcesDropdown = ({ resources }: { resources?: ResourceData[] }) => {
  if (!resources || resources.length === 0) {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropDown
            title="Resources"
            trigger={
              <Button
                asChild
                variant="ghost"
                className={cn(
                  'p-2',
                  'rounded-full',
                  'bg-transparent',
                  'hover:bg-muted/90',
                  'focus-visible:ring-2',
                  'focus-visible:ring-purple-400',
                  'focus:outline-none'
                )}
                aria-label="Download resources"
                onClick={(e) => e.stopPropagation()}
              >
                <span>
                  <FolderOpen
                    className={cn('h-4', 'w-4', 'text-muted-foreground')}
                  />
                </span>
              </Button>
            }
          >
            <ul className="flex flex-col space-y-1 rounded-md bg-background p-2 shadow-md">
              {resources.map((resource) => (
                <li key={resource.id}>
                  <a
                    href={
                      resource.resourceType === 'EXTERNAL'
                        ? resource.externalUrl || ''
                        : `#resource-${resource.id}`
                    }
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
        </TooltipTrigger>
        <TooltipContent side="left" className="text-xs">
          {resources.length === 1
            ? '1 resource available'
            : `${resources.length} resources available`}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Component for rendering lesson status
const LessonStatus = ({
  durationSeconds,
  isAccessible,
}: {
  durationSeconds?: number | null;
  isAccessible: boolean;
}) => {
  return (
    <span
      className={cn(
        'flex',
        'gap-1',
        'items-center',
        'text-muted-foreground',
        'text-xs'
      )}
    >
      {formatDuration(durationSeconds || 0)}
      {!isAccessible && (
        <span
          className={cn(
            'flex',
            'gap-1',
            'items-center',
            'ml-2',
            'text-muted-foreground',
            'text-xs'
          )}
        >
          <Lock className="h-3 w-3" />
        </span>
      )}
    </span>
  );
};

// Component for lesson completion checkbox
const CompletionCheckbox = ({
  isCompleted = false,
  isEnrolled = false,
  onToggle,
}: {
  isCompleted?: boolean;
  isEnrolled?: boolean;
  onToggle?: () => void;
}) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <span>
          <Checkbox
            checked={isCompleted}
            onCheckedChange={() => {
              if (isEnrolled && onToggle) {
                onToggle();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            disabled={!isEnrolled || !onToggle}
            aria-label={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
            className={cn(
              'cursor-pointer',
              'data-[state=checked]:bg-primary',
              'data-[state=checked]:border-primary',
              'data-[state=checked]:hover:bg-primary/80',
              'focus-visible:ring-2',
              'focus-visible:ring-primary',
              'h-4',
              'w-4',
              !isEnrolled && 'cursor-not-allowed opacity-50'
            )}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent side="right" className="text-xs">
        {isEnrolled
          ? isCompleted
            ? 'Mark as incomplete'
            : 'Mark as complete'
          : 'Enroll to track progress'}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

// Internal lecture item component
const LectureItemInner = ({
  lesson,
  lessonNumber,
  isActive,
  onClick,
  onToggleCompletion,
}: LectureItemProps) => {
  const isLocked = lesson.isLocked;
  const isAccessible = !isLocked;
  const isEnrolled = lesson.accessStatus === LessonAccessStatus.FULL_ACCESS;
  const isCompleted = lesson.progress?.isCompleted || false;

  const toggleCompletion = useCallback(() => {
    if (isEnrolled && onToggleCompletion) {
      onToggleCompletion(lesson.id);
    }
  }, [isEnrolled, onToggleCompletion, lesson.id]);

  return (
    <Button
      variant="ghost"
      className={cn(
        'flex h-14 w-full cursor-pointer select-none justify-between rounded-none px-6',
        'focus:outline-none focus-visible:ring-0',
        'transition-colors duration-150 ease-in-out',
        'bg-background hover:bg-muted/10',
        isActive &&
          'border-l-4 border-l-purple-600 bg-muted/10 pl-5 hover:bg-muted/5',
        !isAccessible && 'opacity-70'
      )}
      onClick={isLocked ? undefined : () => onClick(lesson.id)}
      aria-current={isActive ? 'true' : 'false'}
      disabled={!isAccessible}
      asChild
    >
      <div className="flex w-full items-center gap-3">
        {isEnrolled && (
          <CompletionCheckbox
            isCompleted={isCompleted}
            isEnrolled={isEnrolled}
            onToggle={toggleCompletion}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <span
              // biome-disable sort-classes
              className={cn(
                'cursor-pointer',
                'font-semibold',
                'select-none',
                'text-sm',
                isActive ? 'text-purple-500' : 'text-foreground',
                !isAccessible && 'text-muted-foreground'
              )}
              aria-hidden="true"
            >
              {lessonNumber}.
            </span>
            <span
              className={cn(
                'cursor-pointer',
                'font-medium',
                'select-none',
                'text-sm',
                'truncate',
                isActive ? 'text-purple-500' : 'text-foreground',
                !isAccessible && 'text-muted-foreground'
              )}
            >
              {lesson.title}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <ContentTypeIcon contentType={lesson.contentType} />
            <LessonStatus
              durationSeconds={lesson.durationSeconds}
              isAccessible={isAccessible}
            />
          </div>
        </div>
        {isAccessible && <ResourcesDropdown resources={lesson.resources} />}
      </div>
    </Button>
  );
};

// Memoize, only re-render when id, isActive or completion status changes
export const LectureItem = memo(LectureItemInner, (prev, next) => {
  return (
    prev.lesson?.id === next.lesson?.id &&
    prev.lesson.progress?.isCompleted === next.lesson.progress?.isCompleted &&
    prev.isActive === next.isActive
  );
});

LectureItemInner.displayName = 'LectureItem';
