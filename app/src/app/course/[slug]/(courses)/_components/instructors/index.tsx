'use client';

import { ReadMore } from '@/components/global/read-more';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useCourseBySlug } from '@/hooks/course';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { FC } from 'react';

interface CourseInstructorsProps {
  slug: string;
}

interface Instructor {
  instructor: {
    id: string;
    name: string;
    image?: string;
    headline?: string;
    bio?: string;
  };
}

export const CourseInstructors: FC<CourseInstructorsProps> = ({ slug }) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  if (isLoading || !course) {
    return (
      <div className="mb-8">
        <Skeleton className="h-8 w-48 rounded-md" />
        <div className="space-y-6">
          {new Array(2).fill(0).map((_, i) => (
            <div key={i} className="mt-4 space-y-2 rounded-lg">
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-32 rounded-md" />
                  <Skeleton className="h-4 w-48 rounded-md" />
                </div>
              </div>
              <Skeleton className="h-16 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const instructors = (course.instructors as Instructor[]) || [];

  if (instructors.length === 0) {
    return null;
  }

  const headingText = instructors.length > 1 ? 'Instructors' : 'Instructor';

  return (
    <div className="mb-8">
      <h3 className="mb-4 font-bold text-2xl">{headingText}</h3>
      <div className="space-y-6">
        {instructors.map((instructor) => (
          <div key={instructor.instructor.id} className="mt-4 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={instructor.instructor.image || undefined} />
                <AvatarFallback>
                  {instructor.instructor.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </AvatarFallback>
              </Avatar>
              <Link href="#" className="cursor-pointer">
                <h4 className="font-semibold text-lg text-purple-400 underline underline-offset-4">
                  {instructor.instructor.name}
                </h4>
                <p className="mt-2 text-base text-muted-foreground">
                  {instructor.instructor.headline}
                </p>
              </Link>
            </div>
            <ReadMore
              id={`instructor-${instructor.instructor.id}`}
              collapsedHeight={150}
              moreLabel="Show more"
              lessLabel="Show less"
            >
              {instructor.instructor.bio && (
                <div
                  className={cn(
                    'mt-2 text-foreground text-sm',
                    'flex flex-col gap-y-3',
                    '[&_blockquote]:italic',
                    '[&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base',
                    '[&_iframe]:aspect-video'
                  )}
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML content is from trusted CMS source
                  dangerouslySetInnerHTML={{
                    __html: instructor.instructor.bio,
                  }}
                />
              )}
            </ReadMore>
          </div>
        ))}
      </div>
    </div>
  );
};
