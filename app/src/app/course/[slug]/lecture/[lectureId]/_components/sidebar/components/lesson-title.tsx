'use client';

import { cn } from '@/lib/utils';
import { memo, useMemo } from 'react';

interface LessonTitleProps {
  number: number;
  title: string;
  isActive: boolean;
  isAccessible: boolean;
}

// Memoized number display component to prevent unnecessary re-renders
const MemoizedNumberDisplay = memo(function MemoizedNumberDisplay({
  number,
  className,
}: {
  number: number;
  className: string;
}) {
  return <span className={className}>{number}.</span>;
});

// Memoized title display component
const MemoizedTitleDisplay = memo(function MemoizedTitleDisplay({
  title,
}: {
  title: string;
}) {
  return (
    <span className="truncate" title={title}>
      {title}
    </span>
  );
});

// Custom equality function for LessonTitle
const lessonTitlePropsAreEqual = (
  prev: LessonTitleProps,
  next: LessonTitleProps
) => {
  return (
    prev.number === next.number &&
    prev.title === next.title &&
    prev.isActive === next.isActive &&
    prev.isAccessible === next.isAccessible
  );
};

/**
 * Component for rendering lesson title with optimized rendering
 */
export const LessonTitle = memo(function LessonTitle({
  number,
  title,
  isActive,
  isAccessible,
}: LessonTitleProps) {
  // Memoize span class names
  const spanClassNames = useMemo(() => {
    return cn(
      'flex',
      'items-center',
      'text-sm',
      isActive ? 'font-medium text-primary' : 'font-normal',
      !isAccessible && 'text-muted-foreground'
    );
  }, [isActive, isAccessible]);

  // Memoize number class names
  const numberClassNames = useMemo(() => {
    return cn(
      'mr-2',
      'text-muted-foreground',
      'text-xs',
      isActive && 'text-primary'
    );
  }, [isActive]);

  return (
    <span className={spanClassNames}>
      <MemoizedNumberDisplay number={number} className={numberClassNames} />
      <MemoizedTitleDisplay title={title} />
    </span>
  );
}, lessonTitlePropsAreEqual);
