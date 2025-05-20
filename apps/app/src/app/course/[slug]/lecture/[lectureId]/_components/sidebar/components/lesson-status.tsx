'use client';

import { formatDuration } from '@/utils';
import { cn } from '@learnify/design-system/lib/utils';
import { Lock } from 'lucide-react';
import { memo, useMemo } from 'react';

interface LessonStatusProps {
  durationSeconds?: number | null;
  isAccessible: boolean;
}

// Pre-computed class names to avoid recreation on every render
const SPAN_CLASS_NAMES = cn(
  'flex',
  'items-center',
  'text-muted-foreground',
  'text-xs'
);

const LOCK_SPAN_CLASS_NAMES = cn(
  'flex',
  'gap-1',
  'items-center',
  'ml-2',
  'text-muted-foreground',
  'text-xs'
);

// Memoized lock icon to prevent unnecessary re-renders
const MemoizedLockIcon = memo(function MemoizedLockIcon() {
  return <Lock className="h-3 w-3" />;
});

// Custom equality function for LessonStatus
const lessonStatusPropsAreEqual = (
  prev: LessonStatusProps,
  next: LessonStatusProps
) => {
  return (
    prev.durationSeconds === next.durationSeconds &&
    prev.isAccessible === next.isAccessible
  );
};

/**
 * Component for rendering lesson status with optimized rendering
 */
export const LessonStatus = memo(function LessonStatus({
  durationSeconds,
  isAccessible,
}: LessonStatusProps) {
  // Memoize formatted duration to prevent recalculation on re-renders
  const formattedDuration = useMemo(() => {
    return durationSeconds ? formatDuration(durationSeconds) : '';
  }, [durationSeconds]);

  // Memoized lock content - must be called unconditionally before any early returns
  const lockContent = useMemo(() => {
    if (isAccessible) return null;
    return (
      <span className={LOCK_SPAN_CLASS_NAMES}>
        <MemoizedLockIcon />
      </span>
    );
  }, [isAccessible]);

  // If no duration and accessible, don't render anything
  if (!formattedDuration && isAccessible) {
    return null;
  }

  return (
    <span className={SPAN_CLASS_NAMES}>
      {formattedDuration}
      {lockContent}
    </span>
  );
}, lessonStatusPropsAreEqual);
