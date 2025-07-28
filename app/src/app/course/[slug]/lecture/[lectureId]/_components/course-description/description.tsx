'use client';

import { cn } from '@/lib/utils';
import type { CourseDetails } from '@/types';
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
        <div
          className={cn(
            'text-muted-foreground text-sm',
            'flex flex-col gap-y-3',
            '[&_blockquote]:italic',
            '[&_h1]:text-lg [&_h2]:text-base [&_h3]:text-sm',
            '[&_iframe]:aspect-video'
          )}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML content is from trusted CMS source
          dangerouslySetInnerHTML={{ __html: course.description || '' }}
        />
      ) : (
        <p className="text-muted-foreground text-sm italic">
          No description available for this course.
        </p>
      )}
    </div>
  );
});
