'use client';

import { Button } from '@/components/ui/button';
import { useMyEnrollments } from '@/hooks/enrollment';
import Link from 'next/link';
import { EmptyEnrollmentsState } from './empty-state';
import { EnrolledCourseCard } from './enrolled-course-card';
import { EnrolledCoursesSkeleton } from './enrolled-courses-skeleton';

export function EnrolledCoursesList() {
  const { data, error, isLoading } = useMyEnrollments({});

  if (isLoading) {
    return <EnrolledCoursesSkeleton />;
  }

  if (error) {
    return (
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
          <Link href="/courses">Explore Courses</Link>
        </Button>
      </div>
    );
  }

  // Empty state
  if (!data?.enrollments || data.enrollments.length === 0) {
    return <EmptyEnrollmentsState />;
  }

  // Render the list of enrolled courses
  return (
    <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {data.enrollments.map((enrollment) => (
        <EnrolledCourseCard key={enrollment.id} enrollment={enrollment} />
      ))}
    </div>
  );
}
