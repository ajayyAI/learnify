import { RatingStars } from '@/components/global/rating-star';
import { formatDuration, getCourseLevelLabel } from '@/utils';
import { Badge } from '@learnify/design-system/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import type { CourseDetails } from '@learnify/types';
import {
  Clock,
  Globe,
  GraduationCap,
  Info,
  Subtitles,
  Users,
} from 'lucide-react';
import { memo, useMemo } from 'react';

interface CourseHeaderProps {
  course: CourseDetails;
}

export const CourseHeader = memo(function CourseHeader({
  course,
}: CourseHeaderProps) {
  // Memoize date formatting to prevent recalculation on re-renders
  const formattedDate = useMemo(() => {
    const lastUpdateDate = course.lastContentUpdateAt
      ? new Date(course.lastContentUpdateAt)
      : new Date();

    return lastUpdateDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [course.lastContentUpdateAt]);

  return (
    <div className="space-y-4">
      {/* Course Title */}
      <div>
        <h1 className="font-bold text-2xl text-foreground md:text-3xl">
          {course.title}
        </h1>
        {course.subtitle && (
          <p className="mt-1 text-lg text-muted-foreground">
            {course.subtitle}
          </p>
        )}
      </div>

      {/* Rating and Enrollment Stats */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Rating */}
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            <span className="mr-1 font-semibold text-foreground">
              {course.averageRating?.toFixed(1) || '0.0'}
            </span>
            <RatingStars rating={course.averageRating} />
          </div>
          <span className="text-muted-foreground text-sm">
            ({course.reviewCount?.toLocaleString() || 0})
          </span>
        </div>

        {/* Enrollment */}
        <div className="flex items-center gap-1.5">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">
            <span className="font-semibold text-foreground">
              {course.enrollmentCount?.toLocaleString() || 0}
            </span>{' '}
            <span className="text-muted-foreground">students</span>
          </span>
        </div>

        {/* Duration */}
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">
            <span className="font-semibold text-foreground">
              {formatDuration(course.durationSeconds)}
            </span>
          </span>
        </div>

        {/* Level */}
        <div className="flex items-center gap-1.5">
          <GraduationCap className="h-4 w-4 text-muted-foreground" />
          <span className="font-semibold text-foreground text-sm">
            {getCourseLevelLabel(course.level)}
          </span>
        </div>
      </div>

      {/* Last Updated and Language */}
      <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
        <Tooltip>
          <TooltipTrigger className="flex cursor-help items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            <span>Last updated {formattedDate}</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Course content was last updated on this date</p>
          </TooltipContent>
        </Tooltip>

        <div className="flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          <span>{course.language === 'en' ? 'English' : course.language}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <Subtitles className="h-3.5 w-3.5" />
          <span>{course.language === 'en' ? 'English [CC]' : '[CC]'}</span>
        </div>

        {/* If the course is on sale, show a badge */}
        {course.salePrice && (
          <Badge
            variant="outline"
            className="ml-auto border-green-500 text-green-500"
          >
            On Sale
          </Badge>
        )}
      </div>
    </div>
  );
});
