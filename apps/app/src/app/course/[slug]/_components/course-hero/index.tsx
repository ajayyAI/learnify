'use client';

import { useCourseBySlug } from '@/hooks/course';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { Clock, Globe, Subtitles } from 'lucide-react';
import Link from 'next/link';
import { MobileCourseInfo } from './course-info-mobile';

interface CourseHeroProps {
  slug: string;
}

export function CourseHero({ slug }: CourseHeroProps) {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  if (isLoading || !course) {
    return (
      <div className="flex-1">
        <div className="mb-8 space-y-6 lg:hidden">
          <Skeleton className="aspect-video h-[200px] w-full rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-8 w-3/4 rounded-md" />
            <Skeleton className="h-6 w-2/3 rounded-md" />
          </div>
        </div>
        <div className="hidden lg:block">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="my-4 h-10 w-3/4 rounded-md" />
          <Skeleton className="mb-6 h-6 w-2/3 rounded-md" />
          <div className="space-y-4">
            <Skeleton className="h-5 w-1/2 rounded-md" />
            <div className="flex flex-wrap items-center gap-6">
              <Skeleton className="h-5 w-32 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
              <Skeleton className="h-5 w-28 rounded-md" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Use lastContentUpdateAt from TransformedCourse instead of updatedAt
  const lastUpdateDate = course.lastContentUpdateAt
    ? new Date(course.lastContentUpdateAt)
    : new Date();

  const formattedDate = lastUpdateDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex-1">
      <MobileCourseInfo course={course} />
      <div className="hidden lg:block">
        {course.category?.name ? (
          <Badge variant="secondary">{course.category.name}</Badge>
        ) : null}
        <h1 className="my-4 font-bold text-4xl text-white">{course.title}</h1>
        <p className="mb-6 font-medium text-gray-200/80 text-xl">
          {course.subtitle}
        </p>
        <div className="space-y-4 text-gray-300 text-sm">
          <div>
            Created by&nbsp;
            {course.instructors?.map((instructor, i) => (
              <Link
                key={instructor.instructor.id}
                href="#"
                className="text-purple-400 hover:text-purple-300"
              >
                <span>
                  {instructor.instructor.name}
                  {i < (course.instructors?.length || 0) - 1 && ', '}
                </span>
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <span>Last updated {formattedDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-gray-400" />
              <span>
                {course.language === 'en' ? 'English' : course.language}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Subtitles className="h-4 w-4 text-gray-400" />
              <span>{course.language === 'en' ? 'English [CC]' : '[CC]'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
