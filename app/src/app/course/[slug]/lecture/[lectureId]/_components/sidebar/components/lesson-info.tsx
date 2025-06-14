'use client';

import { cn } from '@/lib/utils';
import { memo } from 'react';
import { ContentTypeIcon } from './content-type-icon';

interface LessonInfoProps {
  contentType: string;
}

// Pre-computed class names to avoid recreation on every render
const DIV_CLASS_NAMES = cn('flex', 'items-center', 'gap-2', 'mt-1');

const TYPE_DIV_CLASS_NAMES = cn('flex', 'items-center', 'gap-1');

// Order the components correctly - content type first, then status
const CONTENT_ORDER_CLASS = cn('order-first');

// Custom equality function for LessonInfo
const lessonInfoPropsAreEqual = (
  prev: LessonInfoProps,
  next: LessonInfoProps
) => {
  return prev.contentType === next.contentType;
};

// Memoized content type icon wrapper
const MemoizedContentTypeWrapper = memo(function MemoizedContentTypeWrapper({
  contentType,
}: {
  contentType: string;
}) {
  return (
    <div className={cn(TYPE_DIV_CLASS_NAMES, CONTENT_ORDER_CLASS)}>
      <ContentTypeIcon contentType={contentType} />
    </div>
  );
});

/**
 * Component for rendering lesson info with optimized rendering
 */
export const LessonInfo = memo(function LessonInfo({
  contentType,
}: LessonInfoProps) {
  return (
    <div className={DIV_CLASS_NAMES}>
      <MemoizedContentTypeWrapper contentType={contentType} />
    </div>
  );
}, lessonInfoPropsAreEqual);
