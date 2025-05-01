'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseDetails } from '@learnify/types';

interface DescriptionProps {
  course: CourseDetails;
}

export function Description({ course }: DescriptionProps) {
  const hasDescription =
    !!course.description && course.description !== '<p></p>';

  return (
    <div
      className={cn(
        'prose prose-sm dark:prose-invert max-w-none',
        'prose-headings:font-semibold prose-headings:text-foreground',
        'prose-p:text-muted-foreground prose-p:leading-relaxed',
        'prose-strong:font-medium prose-strong:text-foreground',
        'prose-li:text-muted-foreground',
        'prose-a:text-purple-600 prose-a:no-underline hover:prose-a:underline dark:prose-a:text-purple-400'
      )}
    >
      {hasDescription ? (
        <HtmlParser html={course.description || ''} />
      ) : (
        <p className="text-muted-foreground italic">
          No description available for this course.
        </p>
      )}
    </div>
  );
}
