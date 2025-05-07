'use client';

import { RatingStars } from '@/components/global/rating-star';
import { useCourseBySlug } from '@/hooks/course';
import { Card } from '@learnify/design-system/components/ui/card';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { Crown, Users } from 'lucide-react';

interface CourseStatsProps {
  slug: string;
}

export const CourseStats = ({ slug }: CourseStatsProps) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  if (isLoading || !course) {
    return <Skeleton className="h-24 w-full rounded-lg" />;
  }

  return (
    <Card className="flex flex-col items-center gap-8 bg-card p-3 sm:flex-row sm:p-4 dark:bg-card">
      <div className="flex w-full flex-col items-center gap-3 sm:w-[60%] sm:flex-row sm:items-center">
        <div className="shrink-0 rounded-lg bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7] p-2 sm:p-3">
          <Crown className="h-6 w-6 text-white" />
        </div>
        <div className="flex flex-col text-center sm:text-left">
          <div className="font-semibold text-base text-foreground">
            Transform Your Future
          </div>
          <div className="text-muted-foreground text-sm">
            Join innovators and experts. Empower your career with hands-on
            learning.
          </div>
        </div>
      </div>

      <Separator orientation="vertical" className="mx-3 hidden h-10 sm:block" />

      <div className="flex w-full items-center justify-around gap-4 sm:w-[40%]">
        <div className="flex flex-col items-center">
          <span className="font-bold text-foreground text-xl">
            {course.averageRating ? course.averageRating.toFixed(1) : '0.0'}
          </span>
          <RatingStars rating={course.averageRating || 0} />
          <div className="text-muted-foreground text-xs">
            {course.reviewCount ? course.reviewCount.toLocaleString() : '0'}{' '}
            ratings
          </div>
        </div>

        <Separator orientation="vertical" className="h-10" />

        <div className="flex flex-col items-center">
          <Users className="h-5 w-5 text-muted-foreground" />
          <span
            className="font-semibold text-foreground"
            suppressHydrationWarning
          >
            {course.enrollmentCount
              ? course.enrollmentCount.toLocaleString()
              : '0'}
          </span>
          <p className="text-muted-foreground text-xs">learners</p>
        </div>
      </div>
    </Card>
  );
};
