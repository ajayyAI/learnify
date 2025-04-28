'use client';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

interface EnrolledCoursesSkeletonProps {
  count?: number;
}

export const EnrolledCoursesSkeleton = ({
  count = 6,
}: EnrolledCoursesSkeletonProps) => {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="overflow-hidden">
          <div className="relative">
            {/* Thumbnail skeleton */}
            <Skeleton className="aspect-video w-full" />
            {/* Progress bar skeleton */}
            <Skeleton className="absolute bottom-0 h-1 w-full" />
          </div>

          <CardHeader className="pt-4 pb-2">
            {/* Title skeleton */}
            <Skeleton className="h-6 w-3/4" />
            <div className="mt-2 flex items-center gap-2">
              {/* Badge skeleton */}
              <Skeleton className="h-4 w-16" />
              {/* Duration skeleton */}
              <Skeleton className="h-4 w-12" />
              {/* Lessons count skeleton */}
              <Skeleton className="h-4 w-20" />
            </div>
          </CardHeader>

          <CardContent className="pt-0 pb-2">
            {/* Progress text skeleton */}
            <Skeleton className="h-4 w-24" />
          </CardContent>

          <CardFooter className="pt-2">
            {/* Button skeleton */}
            <Skeleton className="h-9 w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
};
