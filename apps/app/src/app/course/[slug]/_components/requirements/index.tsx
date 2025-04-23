'use client';

import { useCourseBySlug } from '@/hooks/course';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { FC } from 'react';

interface CourseRequirementsProps {
  slug: string;
}

export const CourseRequirements: FC<CourseRequirementsProps> = ({ slug }) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: false },
  });

  if (isLoading || !course) {
    return (
      <div>
        <Skeleton className="mb-4 h-8 w-48 rounded-md" />
        <div className="space-y-2 pl-5">
          {new Array(3).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-6 w-full rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  const prerequisites = course.prerequisites || [];

  return (
    <div>
      <h3 className="mb-4 font-bold text-2xl">Requirements</h3>
      <ul className="list-disc space-y-2 pl-5 text-foreground text-sm">
        {prerequisites.map((req, index) => (
          <li key={index}>{req}</li>
        ))}
      </ul>
    </div>
  );
};
