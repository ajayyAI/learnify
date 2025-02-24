'use client';

import { useCourse } from '@/hooks/courses';
import { formatDuration } from '@/lib/utils';
import { Accordion } from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { SectionItem } from './course-section';

interface CourseContentProps {
  slug: string;
}

export const CourseContent = ({ slug }: CourseContentProps) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;

  if (isLoading || !course) return null;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="mb-2 font-bold text-2xl">Course content</h2>
        <span className="mb-4 flex items-center justify-between text-muted-foreground text-sm">
          {course.sections.length} sections • {course.totalLectures} lectures
          &middot;&nbsp;{formatDuration(course.totalDuration)} total length
        </span>
      </div>

      <Accordion
        type="multiple"
        className="space-y-1 border-t border-r border-l bg-muted/50"
      >
        {course.sections.map((section) => (
          <SectionItem key={section.id} section={section} />
        ))}
      </Accordion>

      {course.sections.length > 10 && (
        <Button className="mt-4 w-full rounded-md border border-primary py-3 text-primary hover:bg-primary/5">
          {course.sections.length - 10} more sections
        </Button>
      )}
    </div>
  );
};
