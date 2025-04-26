import { HtmlParser } from '@/components/global/html-parser';
import { UserAvatar } from '@/components/global/user-widget/user';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseDetails } from '@learnify/types';
import type { FC } from 'react';

interface CourseInstructorsProps {
  course: CourseDetails;
}

export const CourseInstructors: FC<CourseInstructorsProps> = ({ course }) => {
  if (!course) return null;

  const instructors = course.instructors || [];

  if (instructors.length === 0) {
    return (
      <div className="py-4 text-center">
        <p className="text-muted-foreground">
          No instructor information available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {instructors.map((instructor) => {
        const hasBio =
          !!instructor.instructor.bio &&
          instructor.instructor.bio !== '<p></p>';

        return (
          <div key={instructor.instructor.id} className="rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-start sm:gap-4">
              <UserAvatar
                className="h-16 w-16 border-2 border-purple-100 sm:h-20 sm:w-20 dark:border-purple-900"
                image={instructor.instructor.image}
                name={instructor.instructor.name}
              />

              <div className="mt-3 flex-1 sm:mt-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-foreground text-lg">
                    {instructor.instructor.name}
                  </h3>
                  <Badge
                    variant="outline"
                    className="ml-1 border-purple-200 bg-purple-50 text-purple-700 text-xs dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300"
                  >
                    Instructor
                  </Badge>
                </div>

                {instructor.instructor.headline && (
                  <p className="mt-1 text-muted-foreground">
                    {instructor.instructor.headline}
                  </p>
                )}

                {hasBio && (
                  <div className="mt-3">
                    <div
                      className={cn(
                        'prose prose-sm dark:prose-invert max-w-none',
                        'prose-p:text-muted-foreground prose-p:leading-relaxed',
                        'prose-a:text-purple-600 dark:prose-a:text-purple-400'
                      )}
                    >
                      <HtmlParser html={instructor.instructor.bio || ''} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
