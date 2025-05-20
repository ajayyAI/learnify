'use client';

import { cn } from '@learnify/design-system/lib/utils';
import { memo } from 'react';
import { ContentTypeIcon } from './content-type-icon';
import { LessonStatus } from './lesson-status';

interface LessonInfoProps {
  contentType: string;
  durationSeconds?: number | null;
  isAccessible: boolean;
}

// Pre-computed class names to avoid recreation on every render
const DIV_CLASS_NAMES = cn('flex', 'items-center', 'justify-between', 'mt-1');

const TYPE_DIV_CLASS_NAMES = cn('flex', 'items-center', 'gap-1');

// Custom equality function for LessonInfo
const lessonInfoPropsAreEqual = (
  prev: LessonInfoProps,
  next: LessonInfoProps
) => {
  return (
    prev.contentType === next.contentType &&
    prev.durationSeconds === next.durationSeconds &&
    prev.isAccessible === next.isAccessible
  );
};

// Memoized content type icon wrapper
const MemoizedContentTypeWrapper = memo(function MemoizedContentTypeWrapper({
  contentType,
}: {
  contentType: string;
}) {
  return (
    <div className={TYPE_DIV_CLASS_NAMES}>
      <ContentTypeIcon contentType={contentType} />
    </div>
  );
});

/**
 * Component for rendering lesson info with optimized rendering
 */
export const LessonInfo = memo(function LessonInfo({
  contentType,
  durationSeconds,
  isAccessible,
}: LessonInfoProps) {
  return (
    <div className={DIV_CLASS_NAMES}>
      <MemoizedContentTypeWrapper contentType={contentType} />
      <LessonStatus
        durationSeconds={durationSeconds}
        isAccessible={isAccessible}
      />
    </div>
  );
}, lessonInfoPropsAreEqual);
