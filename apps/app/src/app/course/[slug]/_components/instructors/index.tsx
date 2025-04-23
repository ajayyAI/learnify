'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { ReadMore } from '@/components/global/read-more';
import { useCourseBySlug } from '@/hooks/course';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import Link from 'next/link';
import type { FC } from 'react';

interface CourseInstructorsProps {
  slug: string;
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

  const instructors = course.instructors || [];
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
            <ReadMore id={`instructor-${instructor.instructor.id}`}>
              {instructor.instructor.bio && (
                <div className="mt-2 text-foreground text-sm">
                  <HtmlParser html={instructor.instructor.bio} />
                </div>
              )}
            </ReadMore>
          </div>
        ))}
      </div>
    </div>
  );
};
