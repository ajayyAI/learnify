'use client';

import { Skeleton } from '@/components/ui/skeleton';

interface EnrolledCoursesSkeletonProps {
  count?: number;
}

export const EnrolledCoursesSkeleton = ({
  count = 8,
}: EnrolledCoursesSkeletonProps) => {
  return (
    <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-3">
          <Skeleton className="aspect-video w-full" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-12" />
          </div>
        </div>
      ))}
    </div>
  );
};
