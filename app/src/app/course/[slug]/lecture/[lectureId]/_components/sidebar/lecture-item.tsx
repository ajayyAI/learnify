'use client';

import { Button } from '@/components/ui/button';
import { useProgressStore } from '@/hooks/course-watching/progress-tracking/store';
import { cn } from '@/lib/utils';
import { LessonAccessStatus, type LessonSummary } from '@/types';
import { memo, useCallback, useMemo } from 'react';
import {
  LessonInfo,
  LessonStatus,
  MemoizedLessonStatusBadge as LessonStatusBadge,
  LessonTitle,
  ResourcesDropdown,
} from './components';

interface LectureItemProps {
  lesson: LessonSummary;
  lessonNumber: number;
  isActive: boolean;
  onClick: (lessonId: string) => void;
}

/**
 * Internal lecture item component with optimized rendering
 */
function LectureItemInner({
  lesson,
  lessonNumber,
  isActive,
  onClick,
}: LectureItemProps) {
  const isLocked = lesson.isLocked;
  const isAccessible = !isLocked;
  const isEnrolled = lesson.accessStatus === LessonAccessStatus.FULL_ACCESS;

  // Get progress from the store for optimistic updates
  const progressFromStore = useProgressStore((state) =>
    state.getProgress(lesson.id)
  );
  const isCompletedOptimistically = progressFromStore?.isCompleted;
  const isCompletedFromProps = lesson.progress?.isCompleted || false;

  // Prioritize optimistic update if available, otherwise use prop-based status
  const effectiveIsCompleted =
    typeof isCompletedOptimistically === 'boolean'
      ? isCompletedOptimistically
      : isCompletedFromProps;

  // Create a stable reference to the click handler
  const handleClick = useCallback(() => {
    if (!isLocked) {
      onClick(lesson.id);
    }
  }, [isLocked, onClick, lesson.id]);

  // Memoize button class names
  const buttonClassNames = useMemo(() => {
    return cn(
      'flex h-16 w-full cursor-pointer select-none justify-between rounded-none px-6 py-3',
      'focus:outline-none focus-visible:ring-0',
      'transition-colors duration-150 ease-in-out',
      'bg-background hover:bg-muted/10',
      isActive &&
        'border-l-4 border-l-purple-600 bg-muted/10 pl-5 hover:bg-muted/5',
      !isAccessible && 'opacity-70'
    );
  }, [isActive, isAccessible]);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        className={buttonClassNames}
        onClick={handleClick}
        aria-current={isActive ? 'true' : 'false'}
        disabled={!isAccessible}
        asChild
      >
        <div className="flex w-full items-center justify-between pr-2">
          {/* Left side: Status badge + lesson content */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {isEnrolled && (
              <LessonStatusBadge
                isCompleted={effectiveIsCompleted}
                isEnrolled={isEnrolled}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <LessonTitle
                number={lessonNumber}
                title={lesson.title}
                isActive={isActive}
                isAccessible={isAccessible}
              />
              <div className="mt-1 flex items-center gap-2">
                <LessonInfo contentType={lesson.contentType} />
                <LessonStatus
                  durationSeconds={lesson.durationSeconds}
                  isAccessible={isAccessible}
                />
              </div>
            </div>
          </div>

          {/* Right side: Resources dropdown */}
          <div className="ml-2 flex items-center">
            {isAccessible && lesson.resources?.length ? (
              <ResourcesDropdown resources={lesson.resources} />
            ) : null}
          </div>
        </div>
      </Button>
    </div>
  );
}

/**
 * Custom comparison function for LectureItem memoization
 * Only re-renders when critical props change
 */
const lectureItemPropsAreEqual = (
  prev: LectureItemProps,
  next: LectureItemProps
) => {
  // Different lesson ID - should re-render
  if (prev.lesson?.id !== next.lesson?.id) return false;

  // Different active state - should re-render
  if (prev.isActive !== next.isActive) return false;

  // Different lesson number - should re-render
  if (prev.lessonNumber !== next.lessonNumber) return false;

  // Different completion state - should re-render
  const prevCompleted = prev.lesson.progress?.isCompleted || false;
  const nextCompleted = next.lesson.progress?.isCompleted || false;
  if (prevCompleted !== nextCompleted) return false;

  // Check if lesson.id changed, which is a primary key for the callback context
  if (prev.lesson.id !== next.lesson.id) return false;
  if (prev.onClick !== next.onClick) return false;

  // Different title - should re-render
  if (prev.lesson.title !== next.lesson.title) return false;

  // Different content type - should re-render
  if (prev.lesson.contentType !== next.lesson.contentType) return false;

  // Different lock status - should re-render
  if (prev.lesson.isLocked !== next.lesson.isLocked) return false;

  // Different access status - should re-render
  if (prev.lesson.accessStatus !== next.lesson.accessStatus) return false;

  // No changes that require re-render
  return true;
};

// Memoize with optimized comparison to prevent unnecessary re-renders
export const LectureItem = memo(LectureItemInner, lectureItemPropsAreEqual);

// Set display name for better debugging
LectureItemInner.displayName = 'LectureItemInner';
