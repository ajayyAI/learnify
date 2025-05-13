'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { ReadMore } from '@/components/global/read-more';
import { useCourseBySlug } from '@/hooks/course';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { FC } from 'react';

interface CourseDescriptionProps {
  slug: string;
}

export const CourseDescription: FC<CourseDescriptionProps> = ({ slug }) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  if (isLoading || !course) {
    return (
      <div>
        <Skeleton className="mb-4 h-8 w-48 rounded-md" />
        <div className="space-y-2">
          {new Array(4).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="mb-4 font-bold text-2xl">Course Description</h3>
      <ReadMore
        collapsedHeight={300}
        moreLabel="Show more"
        lessLabel="Show less"
        id="course-description"
      >
        <HtmlParser
          html={course.description || '<p>No description available.</p>'}
        />
      </ReadMore>
    </div>
  );
};
