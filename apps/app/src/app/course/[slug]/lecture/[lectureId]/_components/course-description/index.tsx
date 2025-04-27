'use client';

import { ReadMore } from '@/components/global/read-more';
import { useCourseDetails, useCourseStructure } from '@/hooks/course-watching';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { AlertCircle, ArrowUpRight, RefreshCw } from 'lucide-react';
import { ByTheNumbers } from './by-the-numbers';
import { CourseHeader } from './course-header';
import { Description } from './description';
import { CourseInstructors } from './instructors';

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
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <div className="space-y-6">
          {/* Course Header */}
          <div className="space-y-3">
            <Skeleton className="h-7 w-3/4 rounded-lg" /> {/* Course Title */}
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />{' '}
              {/* Instructor Avatar */}
              <Skeleton className="h-5 w-40 rounded-lg" />{' '}
              {/* Instructor Name */}
            </div>
          </div>
          <Skeleton className="h-px w-full" /> {/* Separator */}
          {/* Description Paragraphs */}
          <div className="space-y-4">
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4 rounded-lg" />
          </div>
          {/* Content Details */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-5 w-32 rounded-lg" /> {/* Section Title */}
              <Skeleton className="h-4 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-32 rounded-lg" /> {/* Section Title */}
              <Skeleton className="h-4 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section className="w-full px-4 py-6 lg:px-12">
        <Card className="flex flex-col items-center justify-center space-y-4 p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-500" aria-hidden="true" />
          <h3 className="font-semibold text-xl">
            Failed to load course details
          </h3>
          <p className="text-muted-foreground">
            {error?.message ||
              'An error occurred while loading the course information.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="mt-2"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </Card>
      </section>
    );
  }

  if (!courseDetails) {
    return (
      <section className="w-full px-4 py-6 lg:px-12">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">
            No course information available.
          </p>
        </Card>
      </section>
    );
  }

  return (
    <section className="w-full px-4 py-6 lg:px-12">
      <ReadMore
        id="course-description-read-more"
        collapsedHeight={750}
        fadeHeight={80}
        moreLabel="Show more"
        lessLabel="Show less"
        className="space-y-6"
        buttonClassName="text-purple-500 hover:text-purple-700"
      >
        {/* Course Header with essential information */}
        <CourseHeader course={courseDetails} />

        <Separator className="my-4" />

        {/* About This Course */}
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">About This Course</h3>
          <Card className="p-6">
            <Description course={courseDetails} />
          </Card>
        </div>

        {/* Course Details */}
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Course Details</h3>
          <Card className="p-6">
            <ByTheNumbers
              course={courseDetails}
              chapters={courseStructure?.chapters ?? []}
            />

            {courseDetails.category && (
              <div className="mt-6">
                <h4 className="mb-2 font-medium text-sm">Category</h4>
                <div className="inline-flex items-center rounded-full bg-purple-100 px-3 py-1 font-medium text-purple-800 text-xs dark:bg-purple-950/30 dark:text-purple-300">
                  {courseDetails.category.name}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Instructors */}
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">
            {courseDetails.instructors?.length > 1
              ? 'Instructors'
              : 'Instructor'}
          </h3>
          <Card className="p-6">
            <CourseInstructors course={courseDetails} />
          </Card>
        </div>

        {/* Additional resources or links */}
        {courseDetails.promoVideo && (
          <div className="mt-6">
            <Button
              variant="outline"
              className="flex items-center gap-2 text-purple-600 hover:bg-purple-50 hover:text-purple-700 dark:text-purple-400 dark:hover:bg-purple-950/30 dark:hover:text-purple-300"
              onClick={() =>
                window.open(`/course/${courseDetails.slug}`, '_blank')
              }
            >
              View Course Landing Page
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </ReadMore>
    </section>
  );
}
