'use client';

import { useCourse } from '@/hooks/courses';
import type { FC } from 'react';

interface CourseRequirementsProps {
  slug: string;
}

export const CourseRequirements: FC<CourseRequirementsProps> = ({ slug }) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;
  if (isLoading || !course) return null;

  const requirements = course.requirements || [];

  return (
    <div>
      <h3 className="mb-4 font-bold text-2xl">Requirements</h3>
      <ul className="list-disc space-y-2 pl-5 text-foreground text-sm">
        {requirements.map((req, index) => (
          <li key={index}>{req}</li>
        ))}
      </ul>
    </div>
  );
};
