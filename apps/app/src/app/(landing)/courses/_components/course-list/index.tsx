'use client';

import CourseCard from '@/components/global/course-card';
import { useCourses } from '@/hooks/course';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { PublishStatus } from '@learnify/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const CourseList = () => {
  const { data, error, isLoading, isPending } = useCourses({
    status: PublishStatus.PUBLISHED,
  });
  const courses = data?.courses || [];
  const router = useRouter();

  if (isPending || (isLoading && !data)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
          Explore Our Courses
        </h1>
        <div className="grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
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
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
          Explore Our Courses
        </h1>
        <div className="text-red-500">Error loading courses</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
        Explore Our Courses
      </h1>
      {courses.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-6 py-20">
          <h2 className="font-semibold text-3xl">No courses available</h2>
          <p className="text-muted-foreground text-sm">
            We couldn’t find any courses right now. Please check back later.
          </p>
          <div className="space-x-4">
            <Button variant="outline" onClick={() => router.refresh()}>
              Refresh
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Go Home</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CourseList;
