'use client';

import { DropDown } from '@/components/global/drop-down';
import { useResourceDownload } from '@/hooks/resource';
import { formatDuration } from '@/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import {
  LessonAccessStatus,
  type LessonSummary,
  type ResourceData,
} from '@learnify/types';
import {
  Download,
  FileText,
  FolderOpen,
  Link,
  Loader2,
  Lock,
  PlayCircle,
} from 'lucide-react';
import type { MouseEvent } from 'react';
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
  const { downloadResource, isResourceLoading } = useResourceDownload();

  if (!resources || resources.length === 0) {
    return null;
  }

  const handleResourceClick = (
    resource: ResourceData,
    e: MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();

    // Prevent duplicate downloads if already loading
    if (resource.id && isResourceLoading(resource.id)) {
      return;
    }

    if (resource.resourceType === 'EXTERNAL' && resource.externalUrl) {
      // For external resources, open the URL in a new tab
      window.open(resource.externalUrl, '_blank');
    } else if (resource.resourceType === 'INTERNAL' && resource.id) {
      // For internal resources, use the download hook
      downloadResource(resource.id);
    }
  };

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
                  'bg-transparent',
                  'focus:outline-none',
                  'focus-visible:ring-2',
                  'focus-visible:ring-purple-400',
                  'hover:bg-muted/90',
                  'p-2',
                  'rounded-full'
                )}
                aria-label="Download resources"
                onClick={(e) => e.stopPropagation()}
              >
                <span>
                  <FolderOpen
                    className={cn('h-4', 'text-muted-foreground', 'w-4')}
                  />
                </span>
              </Button>
            }
          >
            <ul className="flex flex-col space-y-1 rounded-md bg-background p-2 shadow-md">
              {resources.map((resource) => {
                const isLoading = resource.id
                  ? isResourceLoading(resource.id)
                  : false;
                const isExternal = resource.resourceType === 'EXTERNAL';

                return (
                  <li key={resource.id}>
                    <button
                      type="button"
                      className={cn(
                        'flex w-full items-center gap-2 text-left text-blue-500 text-sm hover:underline',
                        'border-none outline-none focus:outline-none',
                        isLoading && 'cursor-wait opacity-70'
                      )}
                      aria-label={`${isExternal ? 'Open' : 'Download'} resource: ${resource.title}`}
                      onClick={(e) => handleResourceClick(resource, e)}
                      disabled={isLoading}
                    >
                      <span className="flex-1">{resource.title}</span>
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin text-purple-500" />
                      ) : isExternal ? (
                        <Link className="h-3 w-3 text-muted-foreground" />
                      ) : (
                        <Download className="h-3 w-3 text-muted-foreground" />
                      )}
                    </button>
                  </li>
                );
              })}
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
}) => {
  const handleToggle = useCallback(() => {
    if (isEnrolled && onToggle) {
      onToggle();
    }
  }, [isEnrolled, onToggle]);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span>
            <Checkbox
              checked={isCompleted}
              onCheckedChange={handleToggle}
              onClick={(e) => e.stopPropagation()}
              disabled={!isEnrolled || !onToggle}
              aria-label={
                isCompleted ? 'Mark as incomplete' : 'Mark as complete'
              }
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
};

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

  // Create a stable reference to the toggle handler with minimal dependencies
  const toggleCompletion = useCallback(() => {
    if (isEnrolled && onToggleCompletion) {
      // Apply optimistic UI update immediately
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

// Memoize with optimized comparison to prevent unnecessary re-renders
export const LectureItem = memo(LectureItemInner, (prev, next) => {
  // Only re-render if these critical props haven't changed
  // Note: We're checking for equality, so return false when we SHOULD re-render
  
  // Different lesson ID - should re-render
  if (prev.lesson?.id !== next.lesson?.id) return false;
  
  // Different active state - should re-render
  if (prev.isActive !== next.isActive) return false;
  
  // Different completion state - should re-render
  // Need to handle cases where one might be undefined and the other false
  const prevCompleted = prev.lesson.progress?.isCompleted || false;
  const nextCompleted = next.lesson.progress?.isCompleted || false;
  if (prevCompleted !== nextCompleted) return false;
  
  // Different handler - should re-render
  if (prev.onToggleCompletion !== next.onToggleCompletion) return false;
  
  // No changes that require re-render
  return true;
});

LectureItemInner.displayName = 'LectureItem';
