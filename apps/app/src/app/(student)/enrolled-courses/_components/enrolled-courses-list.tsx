'use client';

import { useMyEnrollments } from '@/hooks/enrollment';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';
import { EmptyEnrollmentsState } from './empty-state';
import { EnrolledCourseCard } from './enrolled-course-card';
import { EnrolledCoursesSkeleton } from './enrolled-courses-skeleton';

export function EnrolledCoursesList() {
  const { data, error, isLoading } = useMyEnrollments({ status: 'ACTIVE' });

  if (isLoading) {
    return <EnrolledCoursesSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
          My Enrolled Courses
        </h1>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <h3 className="font-semibold text-destructive text-xl">
            Error loading your courses
          </h3>
          <p className="mt-2 text-muted-foreground">
            {error instanceof Error
              ? error.message
              : 'Something went wrong. Please try again later.'}
          </p>
          <Button asChild className="mt-4" variant="default">
            <Link href="/explore">Explore Courses</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Empty state
  if (!data?.enrollments || data.enrollments.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
          My Enrolled Courses
        </h1>
        <EmptyEnrollmentsState />
      </div>
    );
  }

  // Render the list of enrolled courses
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
        My Enrolled Courses
      </h1>
      <div className="grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {data.enrollments.map((enrollment) => (
          <EnrolledCourseCard key={enrollment.id} enrollment={enrollment} />
        ))}
      </div>
    </div>
  );
}
