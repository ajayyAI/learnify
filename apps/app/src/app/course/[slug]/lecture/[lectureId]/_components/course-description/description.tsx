'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { CourseWatchingData } from '@learnify/types';

interface DescriptionProps {
  course: CourseWatchingData;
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
