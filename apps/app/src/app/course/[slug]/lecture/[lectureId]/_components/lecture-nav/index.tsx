'use client';

import { UserWidget } from '@/components/global/user-widget';
import { useCourseMetadata, useCourseStructure } from '@/hooks/course-watching';
import { useProgressStore } from '@/hooks/course-watching/progress-tracking/store';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@learnify/design-system/components/ui/popover';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { memo, useMemo } from 'react';

interface LectureNavProps {
  slug: string;
}

/**
 * Navigation bar for the lecture viewing experience
 * Optimized with memoization for better performance
 */
// Progress circle component
const ProgressCircle = memo(({ percentage }: { percentage: number }) => (
  <div className="h-6 w-6 sm:h-8 sm:w-8">
    <svg
      viewBox="0 0 36 36"
      role="img"
      aria-label="Course progress"
      className="h-6 w-6 rotate-[-90deg] sm:h-8 sm:w-8"
    >
      <title>Course progress</title>
      <circle
        cx="18"
        cy="18"
        r="16"
        className="text-gray-200"
        strokeWidth="4"
        stroke="currentColor"
        fill="none"
      />
      <circle
        cx="18"
        cy="18"
        r="16"
        stroke="#9333EA"
        strokeWidth="4"
        strokeDasharray={`${percentage}, 100`}
        fill="none"
      />
    </svg>
  </div>
));

ProgressCircle.displayName = 'ProgressCircle';

// Progress popover component
const ProgressPopover = memo(
  ({ completed, total }: { completed: number; total: number }) => (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="p-2 text-white hover:bg-transparent focus:bg-transparent focus:outline-none focus:ring-0"
          aria-label="Your progress"
        >
          <span className="hidden text-sm md:inline">Your progress</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        sideOffset={4}
        align="end"
        className="w-48 rounded-2xl p-4 text-foreground"
      >
        <p className="text-foreground text-sm">
          {completed} of {total} complete
        </p>
      </PopoverContent>
    </Popover>
  )
);

ProgressPopover.displayName = 'ProgressPopover';

const LectureNav = memo(function LectureNav({ slug }: LectureNavProps) {
  const { user } = useSession();
  const { data: metadata, isLoading: isMetadataLoading } =
    useCourseMetadata(slug);
  const { data: structure, isLoading: isStructureLoading } =
    useCourseStructure(slug);

  // Get progress data from the store
  const progressData = useProgressStore((state) => state.progressData);

  // Calculate progress stats based on local store
  const { completedLessons, totalLessons, progressPercentage } = useMemo(() => {
    if (!structure || !metadata || isMetadataLoading || isStructureLoading) {
      return { completedLessons: 0, totalLessons: 0, progressPercentage: 0 };
    }

    // Get all lesson IDs from the course structure
    const allLessons = structure.chapters.flatMap((chapter) =>
      chapter.lessons.map((lesson) => lesson.id)
    );

    const total = allLessons.length;
    if (total === 0) {
      return { completedLessons: 0, totalLessons: 0, progressPercentage: 0 };
    }

    // Count completed lessons from local store
    const completed = allLessons.filter((lessonId) => {
      const progress = progressData[lessonId];
      return progress?.isCompleted || (progress?.progressPercentage ?? 0) >= 95;
    }).length;

    // Calculate overall progress percentage
    const percentage = Math.round((completed / total) * 100);

    return {
      completedLessons: completed,
      totalLessons: total,
      progressPercentage: percentage,
    };
  }, [
    structure,
    metadata,
    progressData,
    isMetadataLoading,
    isStructureLoading,
  ]);

  const courseTitle = metadata?.title || 'Course';
  const isLoading = isMetadataLoading || isStructureLoading;

  if (isLoading) {
    return (
      <div className="flex w-full items-center justify-between bg-themeBlack px-4 py-2 sm:px-8">
        <div className="flex items-center gap-5">
          <LearnifyLogo />
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-between bg-themeBlack px-4 py-2 sm:px-8">
      <div className="flex items-center gap-5">
        <Link href="/">
          <LearnifyLogo />
        </Link>
        <div className="hidden sm:block">
          <span className="max-w-xs truncate font-bold text-lg text-white">
            {courseTitle}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {!isLoading && user && (
          <div className="flex items-center gap-0">
            <ProgressCircle percentage={progressPercentage} />
            <ProgressPopover
              completed={completedLessons}
              total={totalLessons}
            />
          </div>
        )}
        {user ? (
          <UserWidget />
        ) : (
          <Link href="/sign-in">
            <Button variant="outline">Login</Button>
          </Link>
        )}
      </div>
    </div>
  );
});

export default LectureNav;
