'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { ReadMore } from '@/components/global/read-more';
import { UserAvatar } from '@/components/global/user-widget/user';
import { useCourse } from '@/hooks/courses';
import Link from 'next/link';
import type { FC } from 'react';

interface CourseInstructorsProps {
  slug: string;
}

export const CourseInstructors: FC<CourseInstructorsProps> = ({ slug }) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;
  if (isLoading || !course) return null;

  const instructors = course.instructors || [];
  const headingText = instructors.length > 1 ? 'Instructors' : 'Instructor';

  return (
    <div className="mb-8">
      <h3 className="mb-4 font-bold text-2xl">{headingText}</h3>
      <div className="space-y-6">
        {instructors.map((instructor) => (
          <div
            key={instructor.instructorId}
            className="mt-4 rounded-lg bg-card"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
              <UserAvatar
                className="h-16 w-16 sm:h-20 sm:w-20"
                image={instructor.instructor.image}
                name={instructor.instructor.name}
              />
              <Link
                href={`/instructors/${instructor.instructor.id}`}
                className="cursor-pointer"
              >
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
              maxHeight={250}
            >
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
