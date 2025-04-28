'use client';

import { useMyEnrollments } from '@/hooks/enrollment';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';
import { EmptyEnrollmentsState } from './empty-state';
import { EnrolledCourseCard } from './enrolled-course-card';
import { EnrolledCoursesSkeleton } from './enrolled-courses-skeleton';

/**
 * Component that displays a list of courses the user is enrolled in
 * Uses the simplified useMyEnrollments hook to fetch data
 */
export function EnrolledCoursesList() {
  // Fetch enrollments data using the optimized hook
  const { data, error, isLoading } = useMyEnrollments({ status: 'ACTIVE' });

  // Loading state
  if (isLoading) {
    return <EnrolledCoursesSkeleton />;
  }

  // Error state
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
          <Link href="/explore">Explore Courses</Link>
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
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {data.enrollments.map((enrollment) => (
        <EnrolledCourseCard key={enrollment.id} enrollment={enrollment} />
      ))}
    </div>
  );
}
