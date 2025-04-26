'use client';

import { useCourseDetails, useCourseStructure } from '@/hooks/course-watching';
import { Button } from '@learnify/design-system/components/ui/button';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import dynamic from 'next/dynamic';
import { ByTheNumbers } from './by-the-numbers';
import { CourseHeader } from './course-header';
import { Description } from './description';
import { CourseInstructors } from './instructors';

const ReadMore = dynamic(
  () => import('@/components/global/read-more').then((mod) => mod.ReadMore),
  { ssr: false, loading: () => <Skeleton className="h-4 w-full" /> }
);

interface CourseDescriptionProps {
  slug: string;
}

export function CourseDescription({ slug }: CourseDescriptionProps) {
  const {
    data: courseDetails,
    isLoading: isCourseDetailsLoading,
    error: courseDetailsError,
  } = useCourseDetails(slug);

  const {
    data: courseStructure,
    isLoading: isStructureLoading,
    error: structureError,
  } = useCourseStructure(slug);

  const isLoading = isCourseDetailsLoading || isStructureLoading;
  const error = courseDetailsError || structureError;

  const refetch = () => {
    window.location.reload();
  };

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
        <div className="space-y-6">
          <Skeleton className="h-8 w-1/2 rounded-lg" />
          <Skeleton className="h-4 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
        <div className="flex flex-col items-center justify-center space-y-4 p-4 text-center">
          <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
          <p className="font-medium text-red-500 text-sm">
            Failed to load course description. Please try again.
          </p>
          <Button variant="outline" size="sm" onClick={refetch}>
            Retry
          </Button>
        </div>
      </section>
    );
  }

  if (!courseDetails) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
        <div className="p-4 text-center text-muted-foreground text-sm">
          No course information available.
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
      <ReadMore
        id="course-description-read-more"
        collapsedHeight={750}
        fadeHeight={80}
        moreLabel="Show more"
        lessLabel="Show less"
        className="space-y-4"
        buttonClassName="text-purple-500 hover:text-purple-700"
      >
        <CourseHeader course={courseDetails} />
        <Separator className="my-2" />

        <div className="flex flex-col items-start justify-between py-2 sm:flex-row">
          <div className="w-full pb-2 font-bold text-base text-foreground sm:w-1/3 sm:font-medium sm:text-sm">
            By the Numbers
          </div>
          <div className="w-full sm:w-2/3">
            <ByTheNumbers
              course={courseDetails}
              chapters={courseStructure?.chapters ?? []}
            />
          </div>
        </div>
        <Separator className="my-2" />

        <div className="flex flex-col items-start justify-between py-2 sm:flex-row">
          <div className="w-full pb-2 font-bold text-base text-foreground sm:w-1/3 sm:font-medium sm:text-sm">
            Description
          </div>
          <div className="w-full sm:w-2/3">
            <Description course={courseDetails} />
          </div>
        </div>
        <Separator className="my-2" />

        <div className="flex flex-col items-start justify-between py-2 sm:flex-row">
          <div className="w-full pb-2 font-bold text-base text-foreground sm:w-1/3 sm:font-medium sm:text-sm">
            Instructors
          </div>
          <div className="w-full sm:w-2/3">
            <CourseInstructors course={courseDetails} />
          </div>
        </div>
      </ReadMore>
    </section>
  );
}
