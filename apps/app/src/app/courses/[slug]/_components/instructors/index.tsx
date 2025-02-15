'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { useCourse } from '@/hooks/courses';
import type { FC } from 'react';

interface CourseInstructorsProps {
  slug: string;
}

export const CourseInstructors: FC<CourseInstructorsProps> = ({ slug }) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;
  if (isLoading || !course) return null;

  return (
    <div className="space-y-6">
      {course.instructors.map((instructor) => (
        <div key={instructor.instructorId} className="rounded-lg bg-card p-4">
          <h3 className="mb-2 font-semibold text-xl">
            {instructor.instructor.name}
          </h3>
          {instructor.instructor.bio && (
            <div className="prose dark:prose-invert">
              <HtmlParser html={instructor.instructor.bio} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
