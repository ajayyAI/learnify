'use client';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { EnrolledCourseWithDetails } from '@/types';
import { CourseLevel } from '@/types';
import { formatDuration } from '@/utils';
import { Clock, PlayCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

// Map course levels to user-friendly display text
const LEVEL_DISPLAY = {
  [CourseLevel.BEGINNER]: 'Beginner',
  [CourseLevel.INTERMEDIATE]: 'Intermediate',
  [CourseLevel.ADVANCED]: 'Advanced',
  [CourseLevel.ALL_LEVELS]: 'All Levels',
};

interface EnrolledCourseCardProps {
  enrollment: EnrolledCourseWithDetails;
}

export const EnrolledCourseCard = ({ enrollment }: EnrolledCourseCardProps) => {
  const { course, progressPercentage, lastLessonId } = enrollment;
  const { title, slug, level, thumbnailUrl, durationSeconds, lessonCount } =
    course;

  // Format total duration for display
  const duration = formatDuration(durationSeconds ?? 0);

  // Determine the URL for continuing the course
  const continueUrl = lastLessonId
    ? `/course/${slug}/lecture/${lastLessonId}`
    : `/course/${slug}/lecture`;

  return (
    <Card className="group cursor-pointer overflow-hidden border bg-card transition-all duration-300 hover:shadow-md">
      <Link href={continueUrl} className="block">
        <div className="relative">
          {/* Course thumbnail */}
          <div className="relative aspect-video w-full overflow-hidden">
            <Image
              src={thumbnailUrl || '/images/course-placeholder.jpg'}
              alt={title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>

          {/* Progress bar */}
          <div className="absolute right-0 bottom-0 left-0">
            <Progress value={progressPercentage} className="h-1 rounded-none" />
          </div>
        </div>

        <CardHeader className="pt-4 pb-2">
          <div className="flex items-start justify-between">
            <h3 className="line-clamp-2 font-semibold text-lg">{title}</h3>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <Badge variant="outline" className="px-2 py-0">
              {LEVEL_DISPLAY[level]}
            </Badge>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{duration}</span>
            </div>
            <div className="flex items-center gap-1">
              <span>{lessonCount} lessons</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-2">
          <div className="flex items-center justify-between">
            <div className="text-sm">
              <span className="font-medium">
                {progressPercentage}% complete
              </span>
            </div>
          </div>
        </CardContent>
      </Link>

      <CardFooter className="pt-2">
        <Link
          href={continueUrl}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <PlayCircle className="h-4 w-4" />
          {progressPercentage > 0 ? 'Continue Learning' : 'Start Learning'}
        </Link>
      </CardFooter>
    </Card>
  );
};
