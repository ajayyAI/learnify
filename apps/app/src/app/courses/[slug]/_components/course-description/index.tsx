'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { ReadMore } from '@/components/global/read-more';
import { useCourse } from '@/hooks/courses';
import type { FC } from 'react';

interface CourseDescriptionProps {
  slug: string;
}

export const CourseDescription: FC<CourseDescriptionProps> = ({ slug }) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;
  if (isLoading || !course) return null;

  return (
    <div className="mb-8">
      <h3 className="mb-4 font-bold text-2xl">Course Description</h3>
      <ReadMore id="course-description" maxHeight={200}>
        <HtmlParser
          html={course?.description || '<p>No description available.</p>'}
        />
      </ReadMore>
    </div>
  );
};
