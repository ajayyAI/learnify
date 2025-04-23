'use client';

import { RatingStars } from '@/components/global/rating-star';
import { formatDuration } from '@/lib/utils';
import type { Course, TransformedCourse } from '@learnify/types';
import { Clock, Globe, Subtitles } from 'lucide-react';

interface CourseHeaderProps {
  course: Course | TransformedCourse;
}

export function CourseHeader({ course }: CourseHeaderProps) {
  const lastUpdateDate = course.lastContentUpdateAt
    ? new Date(course.lastContentUpdateAt)
    : new Date();

  const formattedDate = lastUpdateDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  return (
    <div className="space-y-6">
      {course.title && (
        <p className="block font-medium text-xl sm:hidden md:text-2xl">
          {course.title}
        </p>
      )}

      {course.subtitle && (
        <p className="font-medium text-muted-foreground text-xl md:text-2xl">
          {course.subtitle}
        </p>
      )}

      {/* Row 1: Rating, Students, Duration */}
      <div className="flex flex-col gap-4 py-2 sm:flex-row lg:gap-16">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-bold text-foreground text-xl">
            {course.averageRating?.toFixed(1) || '0.0'}
            <RatingStars rating={course.averageRating} />
          </div>
          <div className="text-muted-foreground text-sm">
            ({course.reviewCount?.toLocaleString()} reviews)
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold text-foreground text-xl">
            {course.enrollmentCount?.toLocaleString()}
          </div>
          <div className="text-muted-foreground text-sm">students</div>
        </div>

        <div className="space-y-1">
          <div className="font-bold text-foreground text-xl">
            {formatDuration(course.durationSeconds)}
          </div>
          <div className="text-muted-foreground text-sm">Duration</div>
        </div>
      </div>

      <div className="space-y-2 py-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          <span className="text-foreground text-sm">
            Last updated {formattedDate}
          </span>
        </div>
        <div className="flex flex-col gap-4 pt-3 sm:flex-row">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground text-sm">
              {course.language === 'en' ? 'English' : course.language}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Subtitles className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground text-sm">
              {course.language === 'en' ? 'English [CC]' : '[CC]'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
