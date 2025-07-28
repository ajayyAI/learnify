'use client';

import { memo } from 'react';
import { ContentTypeIcon } from './content-type-icon';

interface LessonInfoProps {
  contentType: string;
}

// Custom equality function for LessonInfo
const lessonInfoPropsAreEqual = (
  prev: LessonInfoProps,
  next: LessonInfoProps
) => {
  return prev.contentType === next.contentType;
};

/**
 * Component for rendering lesson info with optimized rendering
 */
export const LessonInfo = memo(function LessonInfo({
  contentType,
}: LessonInfoProps) {
  return <ContentTypeIcon contentType={contentType} />;
}, lessonInfoPropsAreEqual);
