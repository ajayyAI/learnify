'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { Course, TransformedCourse } from '@learnify/types';

interface DescriptionProps {
  course: Course | TransformedCourse;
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
