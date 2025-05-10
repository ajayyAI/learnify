'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { CourseDetails } from '@learnify/types';

interface DescriptionProps {
  course: CourseDetails;
}

export function Description({ course }: DescriptionProps) {
  const hasDescription =
    !!course.description && course.description !== '<p></p>';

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
}
