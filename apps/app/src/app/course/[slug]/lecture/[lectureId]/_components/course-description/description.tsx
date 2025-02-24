'use client';

import { HtmlParser } from '@/components/global/html-parser';
import type { TCourse } from '@learnify/types';

interface DescriptionProps {
  course: TCourse;
}

export function Description({ course }: DescriptionProps) {
  return (
    <div className="space-y-3">
      <HtmlParser
        html={course.description || '<p>No description available</p>'}
      />
    </div>
  );
}
