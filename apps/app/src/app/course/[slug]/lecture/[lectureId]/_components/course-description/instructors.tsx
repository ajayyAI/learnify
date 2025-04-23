'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { UserAvatar } from '@/components/global/user-widget/user';
import type { Course, TransformedCourse } from '@learnify/types';
import type { FC } from 'react';

interface CourseInstructorsProps {
  course: Course | TransformedCourse;
}

export const CourseInstructors: FC<CourseInstructorsProps> = ({ course }) => {
  if (!course) return null;

  const instructors = course.instructors || [];
  const headingText = instructors.length > 1 ? 'Instructors' : 'Instructor';

  return (
    <div className="mb-8">
      <h3 className="mb-4 font-bold text-2xl">{headingText}</h3>
      <div className="space-y-6">
        {instructors.map((instructor) => (
          <div key={instructor.instructor.id} className="mt-4 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
              <UserAvatar
                className="h-16 w-16 sm:h-16 sm:w-16"
                image={instructor.instructor.image}
                name={instructor.instructor.name}
              />
              <div>
                <h4 className="font-semibold text-lg text-purple-400 underline underline-offset-4">
                  {instructor.instructor.name}
                </h4>
                <p className="mt-2 text-base text-muted-foreground">
                  {instructor.instructor.headline}
                </p>
              </div>
            </div>
            {instructor.instructor.bio && (
              <div className="mt-2 text-foreground text-sm">
                <HtmlParser html={instructor.instructor.bio} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
