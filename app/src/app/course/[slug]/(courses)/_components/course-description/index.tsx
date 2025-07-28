'use client';

import { ReadMore } from '@/components/global/read-more';
import { Skeleton } from '@/components/ui/skeleton';
import { useCourseBySlug } from '@/hooks/course';
import { cn } from '@/lib/utils';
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

  const description = course.description;

  if (!description) {
    return (
      <div>
        <h3 className="mb-4 font-bold text-2xl">Course Description</h3>
        <p className="text-muted-foreground">No description available.</p>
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
        <div
          className={cn(
            'flex flex-col gap-y-3 text-themeTextGray',
            '[&_blockquote]:italic',
            '[&_h1]:text-4xl [&_h2]:text-3xl [&_h3]:text-2xl',
            '[&_iframe]:aspect-video'
          )}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML content is from trusted CMS source
          dangerouslySetInnerHTML={{ __html: description }}
        />
      </ReadMore>
    </div>
  );
};
