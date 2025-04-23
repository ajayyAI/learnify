'use client';

import { useCourseBySlug } from '@/hooks/course';
import { formatDuration } from '@/lib/utils';
import { Accordion } from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { TransformedCourse } from '@learnify/types';
import { useState } from 'react';
import { SectionItem } from './course-section';

interface CourseContentProps {
  slug: string;
}

export const CourseContent = ({ slug }: CourseContentProps) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });
  const [showAll, setShowAll] = useState(false);

  if (isLoading || !course) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-8 w-48 rounded-md" />

        <div className="space-y-2">
          {new Array(3).fill(0).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <div className="ml-4 space-y-2">
                {new Array(3).fill(0).map((_, j) => (
                  <Skeleton key={j} className="h-8 w-full rounded-md" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const transformedCourse = course as TransformedCourse;
  const chapters = transformedCourse.chapters ?? [];

  const chapterCount = transformedCourse.chapterCount ?? chapters.length;
  const videoCount = transformedCourse.videoLessonCount ?? 0;
  const documentCount = transformedCourse.documentLessonCount ?? 0;
  const totalLessons = videoCount + documentCount;
  const totalDuration = transformedCourse.totalVideoSeconds ?? 0;

  return (
    <div className="w-full space-y-4">
      <div>
        <h2 className="mb-2 font-bold text-2xl">Course content</h2>
        <span className="flex items-center justify-between text-muted-foreground text-sm">
          {chapterCount} {chapterCount === 1 ? 'section' : 'sections'} •{' '}
          {totalLessons} {totalLessons === 1 ? 'lecture' : 'lectures'} •{' '}
          {formatDuration(totalDuration)} total length
        </span>
      </div>

      <Accordion
        type="multiple"
        className="space-y-1 border-t border-r border-l bg-muted/50"
      >
        {chapters.map((chapter, idx) => (
          <div
            key={chapter.id}
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              idx < 10 || showAll
                ? 'max-h-screen opacity-100'
                : 'max-h-0 opacity-0'
            }`}
          >
            <SectionItem chapter={chapter} />
          </div>
        ))}
      </Accordion>

      {chapters.length > 10 && (
        <Button
          className="w-full rounded-md bg-primary/5 py-3 text-white hover:bg-primary/10"
          onClick={() => setShowAll((prev) => !prev)}
        >
          {showAll
            ? 'Show less sections'
            : `${chapters.length - 10} more sections`}
        </Button>
      )}
    </div>
  );
};
