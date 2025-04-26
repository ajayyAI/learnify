'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { CourseDetails } from '@learnify/types';

interface DescriptionProps {
  course: CourseDetails;
}

export function Description({ course }: DescriptionProps) {
  return (
    <div>
      <HtmlParser
        html={course.description || '<p>No description available</p>'}
      />
    </div>
  );
}
