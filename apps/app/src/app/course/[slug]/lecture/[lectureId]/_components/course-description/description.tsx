'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { CourseDetails } from '@learnify/types';
import { memo, useMemo } from 'react';

interface DescriptionProps {
  course: CourseDetails;
}

export const Description = memo(function Description({
  course,
}: DescriptionProps) {
  // Memoize the description check to prevent recalculation on re-renders
  const hasDescription = useMemo(
    () => !!course.description && course.description !== '<p></p>',
    [course.description]
  );

  return (
    <div>
      {hasDescription ? (
        <HtmlParser
          className="text-muted-foreground text-sm"
          html={course.description || ''}
        />
      ) : (
        <p className="text-muted-foreground text-sm italic">
          No description available for this course.
        </p>
      )}
    </div>
  );
});
