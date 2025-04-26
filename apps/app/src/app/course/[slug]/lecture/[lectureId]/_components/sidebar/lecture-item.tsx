'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import { cn } from '@learnify/design-system/lib/utils';
import { LessonAccessStatus } from '@learnify/types/dist/course/watching';
import type {
  LessonSummary,
  ResourceData,
} from '@learnify/types/dist/course/watching';
import { Download, FileText, Lock, PlayCircle } from 'lucide-react';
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

  return contentType === 'VIDEO' ? (
    <PlayCircle className={iconClasses} aria-hidden="true" />
  ) : (
    <FileText className={iconClasses} aria-hidden="true" />
  );
};

// Component for rendering resources dropdown
const ResourcesDropdown = ({ resources }: { resources?: ResourceData[] }) => {
  if (!resources || resources.length === 0) {
    return null;
  }

  return (
    <DropDown
      title="Download Resources"
      trigger={
        <Button
          asChild
          variant="ghost"
          className={cn(
            'focus-visible:ring-2',
            'focus-visible:ring-purple-400',
            'focus:outline-none',
            'p-1'
          )}
          aria-label="Download resources"
          onClick={(e) => e.stopPropagation()}
        >
          <span>
            <Download className={cn('h-4', 'w-4', 'text-muted-foreground')} />
          </span>
        </Button>
      }
    >
      <ul className="flex flex-col space-y-1">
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
  isLoading = false,
  onToggle,
}: {
  isCompleted?: boolean;
  isEnrolled?: boolean;
  isLoading?: boolean;
  onToggle?: () => void;
}) => (
  <Checkbox
    checked={isCompleted}
    onCheckedChange={() => {
      if (isEnrolled && onToggle && !isLoading) {
        onToggle();
      }
    }}
    onClick={(e) => e.stopPropagation()}
    disabled={isLoading || !isEnrolled || !onToggle}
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
);

// Internal lecture item component
const LectureItemInner = ({
  lesson,
  lessonNumber,
  isActive,
  onClick,
  onToggleCompletion,
}: LectureItemProps) => {
  // Extract data from the lesson
  const isLocked = lesson.isLocked;
  const isAccessible = !isLocked;
  const isEnrolled = lesson.accessStatus === LessonAccessStatus.FULL_ACCESS;
  const serverCompleted = lesson.progress?.isCompleted || false;
  // Optimistic override based on pending toggles
  const optimisticCompleted = useLectureStore(
    (state) => state.optimisticProgress[lesson.id]
  );
  const isCompleted =
    optimisticCompleted !== undefined ? optimisticCompleted : serverCompleted;
  const isToggling = useLectureStore((state) =>
    state.pendingLessonProgress.includes(lesson.id)
  );

  const toggleCompletion = useCallback(() => {
    if (!isEnrolled || !onToggleCompletion) return;
    onToggleCompletion(lesson.id);
  }, [isEnrolled, onToggleCompletion, lesson.id]);

  return (
    <Button
      variant={isActive ? 'secondary' : 'ghost'}
      className={cn(
        'bg-muted/10',
        'cursor-pointer',
        'flex',
        'focus-visible:ring-0',
        'focus:outline-none',
        'group',
        'h-14',
        'hover:bg-gray-300/30',
        'justify-between',
        'px-6',
        'rounded-none',
        'select-none',
        'transition-colors',
        'w-full',
        isActive && 'bg-gray-300/30 hover:bg-gray-300/30',
        !isAccessible && 'opacity-70'
      )}
      onClick={isLocked ? undefined : () => onClick(lesson.id)}
      aria-current={isActive ? 'true' : 'false'}
      disabled={!isAccessible}
      asChild
    >
      <div className="flex w-full items-center justify-between">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'cursor-pointer',
                'font-semibold',
                'select-none',
                'text-sm',
                isActive ? 'text-primary' : 'text-muted-foreground',
                !isAccessible && 'text-muted-foreground/70'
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
                isActive ? 'text-primary' : 'text-foreground',
                !isAccessible && 'text-muted-foreground/70'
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
        <div className="flex items-center gap-2">
          {isAccessible && <ResourcesDropdown resources={lesson.resources} />}

          {isEnrolled && (
            <CompletionCheckbox
              isCompleted={isCompleted}
              isEnrolled={isEnrolled}
              isLoading={isToggling}
              onToggle={toggleCompletion}
            />
          )}
        </div>
      </div>
    </Button>
  );
};

// Memoize, only re-render when id, isActive or completion status changes
export const LectureItem = memo(
  LectureItemInner,
  (prev, next) => {
    // Compare by optimistic override first
    const prevOpt = prev?.lesson && prev.lesson.id
      ? useLectureStore.getState().optimisticProgress[prev.lesson.id]
      : undefined;
    const nextOpt = next?.lesson && next.lesson.id
      ? useLectureStore.getState().optimisticProgress[next.lesson.id]
      : undefined;
    const prevComp = prevOpt !== undefined ? prevOpt : prev.lesson.progress?.isCompleted || false;
    const nextComp = nextOpt !== undefined ? nextOpt : next.lesson.progress?.isCompleted || false;
    const prevToggling = useLectureStore.getState().pendingLessonProgress.includes(prev.lesson.id);
    const nextToggling = useLectureStore.getState().pendingLessonProgress.includes(next.lesson.id);
    return (
      prev.lesson.id === next.lesson.id &&
      prevComp === nextComp &&
      prevToggling === nextToggling &&
      prev.isActive === next.isActive
    );
  }
);

LectureItem.displayName = 'LectureItem';
