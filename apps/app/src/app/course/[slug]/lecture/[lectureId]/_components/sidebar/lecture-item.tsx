'use client';

import { useProgressStore } from '@/hooks/course-watching/progress-tracking/store';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { LessonAccessStatus, type LessonSummary } from '@learnify/types';
import { memo, useCallback, useMemo } from 'react';
import {
  CompletionCheckbox,
  LessonInfo,
  LessonTitle,
  ResourcesDropdown,
} from './components';

interface LectureItemProps {
  lesson: LessonSummary;
  lessonNumber: number;
  isActive: boolean;
  onClick: (lessonId: string) => void;
  onToggleCompletion?: (
    lessonId: string,
    currentActualIsCompleted: boolean
  ) => void;
}

/**
 * Internal lecture item component with optimized rendering
 */
function LectureItemInner({
  lesson,
  lessonNumber,
  isActive,
  onClick,
  onToggleCompletion,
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

  // Create a stable reference to the toggle handler with minimal dependencies
  const toggleCompletion = useCallback(() => {
    if (isEnrolled && onToggleCompletion) {
      onToggleCompletion(lesson.id, effectiveIsCompleted);
    }
  }, [isEnrolled, onToggleCompletion, lesson.id, effectiveIsCompleted]);

  // Create a stable reference to the click handler
  const handleClick = useCallback(() => {
    if (!isLocked) {
      onClick(lesson.id);
    }
  }, [isLocked, onClick, lesson.id]);

  // Memoize button class names
  const buttonClassNames = useMemo(() => {
    return cn(
      'flex h-14 w-full cursor-pointer select-none justify-between rounded-none px-6',
      'focus:outline-none focus-visible:ring-0',
      'transition-colors duration-150 ease-in-out',
      'bg-background hover:bg-muted/10',
      isActive &&
        'border-l-4 border-l-purple-600 bg-muted/10 pl-5 hover:bg-muted/5',
      !isAccessible && 'opacity-70'
    );
  }, [isActive, isAccessible]);

  return (
    <Button
      variant="ghost"
      className={buttonClassNames}
      onClick={handleClick}
      aria-current={isActive ? 'true' : 'false'}
      disabled={!isAccessible}
      asChild
    >
      <div className="flex w-full items-center gap-3">
        {isEnrolled && (
          <CompletionCheckbox
            isCompleted={effectiveIsCompleted}
            isEnrolled={isEnrolled}
            onToggle={toggleCompletion}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <LessonTitle
            number={lessonNumber}
            title={lesson.title}
            isActive={isActive}
            isAccessible={isAccessible}
          />
          <LessonInfo
            contentType={lesson.contentType}
            durationSeconds={lesson.durationSeconds}
            isAccessible={isAccessible}
          />
        </div>
        {isAccessible && <ResourcesDropdown resources={lesson.resources} />}
      </div>
    </Button>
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

  // If onToggleCompletion is different, it might indicate a change in parent state
  // that affects this item, so re-render. This is important if the parent's
  // callback identity changes due to its own dependencies.
  // Also check if the lesson.id changed, which is a primary key for the callback context.
  if (
    prev.onToggleCompletion !== next.onToggleCompletion ||
    prev.lesson.id !== next.lesson.id
  )
    return false;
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
