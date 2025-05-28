'use client';

import { cn } from '@learnify/design-system/lib/utils';
import { Check } from 'lucide-react';
import { memo } from 'react';

interface LessonStatusBadgeProps {
  isCompleted?: boolean;
  isEnrolled?: boolean;
}

/**
 * Displays a badge indicating lesson completion status
 */
export function LessonStatusBadge({
  isCompleted = false,
  isEnrolled = false,
}: LessonStatusBadgeProps) {
  const badgeClassNames = cn(
    'flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-200',
    isCompleted
      ? 'border-green-500 bg-green-500 text-white'
      : 'border-muted-foreground/40 bg-muted/40 text-muted-foreground/60',
    !isEnrolled && 'opacity-50',
    'group-hover:border-primary/50 group-hover:bg-muted/60'
  );

  return (
    <div className={badgeClassNames} aria-hidden="true">
      <Check className="h-3 w-3" strokeWidth={3} />
    </div>
  );
}

export const MemoizedLessonStatusBadge = memo(
  LessonStatusBadge,
  (prev, next) => {
    return (
      prev.isCompleted === next.isCompleted &&
      prev.isEnrolled === next.isEnrolled
    );
  }
);
