'use client';

import { ReadMore } from '@/components/global/read-more';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Separator } from '@learnify/design-system/components/ui/separator';
import type { CourseDetails } from '@learnify/types';
import type { ChapterSummary } from '@learnify/types/dist/course/watching';
import { ArrowUpRight } from 'lucide-react';
import { memo, useCallback } from 'react';
import { ByTheNumbers } from '../by-the-numbers';
import { CourseHeader } from '../course-header';
import { Description } from '../description';
import { CourseInstructors } from '../instructors';

interface CourseContentProps {
  courseDetails: CourseDetails;
  courseStructure: { chapters: ChapterSummary[] } | null | undefined;
}

/**
 * Main course content component
 * Memoized to prevent unnecessary re-renders
 */
export const CourseContent = memo(function CourseContent({
  courseDetails,
  courseStructure,
}: CourseContentProps) {
  // Memoize the landing page handler to prevent unnecessary re-renders
  const handleViewLandingPage = useCallback(() => {
    window.open(`/course/${courseDetails.slug}`, '_blank');
  }, [courseDetails.slug]);

  return (
    <ReadMore
      id="course-description-read-more"
      collapsedHeight={750}
      fadeHeight={80}
      moreLabel="Show more"
      lessLabel="Show less"
      className="space-y-6"
      buttonClassName="text-purple-500 hover:text-purple-700"
    >
      <CourseHeader course={courseDetails} />
      <Separator className="my-4" />

      <section className="space-y-4">
        <h3 className="font-semibold text-lg">About This Course</h3>
        <Card className="p-6">
          <Description course={courseDetails} />
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="font-semibold text-lg">Course Details</h3>
        <Card className="p-6">
          <ByTheNumbers
            course={courseDetails}
            chapters={courseStructure?.chapters || []}
          />
          {courseDetails.category && (
            <div className="mt-6">
              <h4 className="mb-2 font-medium text-sm">Category</h4>
              <div className="inline-flex items-center rounded-full border border-purple-800 bg-purple-100 px-3 py-1 font-medium text-purple-800/20 text-xs dark:bg-purple-950/30 dark:text-purple-300">
                {courseDetails.category.name}
              </div>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="font-semibold text-lg">
          {courseDetails.instructors?.length > 1 ? 'Instructors' : 'Instructor'}
        </h3>
        <CourseInstructors course={courseDetails} />
      </section>

      {courseDetails.promoVideo && (
        <div className="mt-6">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={handleViewLandingPage}
          >
            View Course Landing Page
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </ReadMore>
  );
});
