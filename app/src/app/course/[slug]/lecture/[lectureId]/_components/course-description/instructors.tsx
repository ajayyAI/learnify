import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { CourseDetails } from '@/types';
import { memo, useMemo } from 'react';

interface CourseInstructorsProps {
  course: CourseDetails;
}

export const CourseInstructors = memo(function CourseInstructors({
  course,
}: CourseInstructorsProps) {
  // Memoize instructors to prevent unnecessary re-renders - moved before conditional return
  const instructors = useMemo(
    () => course?.instructors || [],
    [course?.instructors]
  );

  if (!course) return null;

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
        // Pre-compute bio check without useMemo to avoid conditional hook calls
        const hasBio =
          !!instructor.instructor.bio &&
          instructor.instructor.bio !== '<p></p>';

        return (
          <div key={instructor.instructor.id} className="rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-start sm:gap-4">
              <Avatar className="h-16 w-16 border-2 border-purple-100 sm:h-20 sm:w-20 dark:border-purple-900">
                <AvatarImage src={instructor.instructor.image || undefined} />
                <AvatarFallback>
                  {instructor.instructor.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </AvatarFallback>
              </Avatar>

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
                        'text-muted-foreground text-sm',
                        'flex flex-col gap-y-2',
                        '[&_blockquote]:italic',
                        '[&_h1]:text-base [&_h2]:text-sm [&_h3]:text-xs',
                        '[&_iframe]:aspect-video'
                      )}
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML content is from trusted CMS source
                      dangerouslySetInnerHTML={{
                        __html: instructor.instructor.bio || '',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
});
