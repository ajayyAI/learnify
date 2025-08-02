'use client';

import { ReviewButton } from '@/components/global/review-system';
import { UserWidget } from '@/components/global/user-widget';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useCourseProgressStats } from '@/hooks/course-watching/progress-tracking/hooks/use-course-progress-stats';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { ChevronDown, ChevronLeft, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { memo } from 'react';

export interface CourseProgress {
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
}

/**
 * Navigation bar for the lecture viewing experience
 * Optimized with memoization for better performance
 */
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

interface LectureNavProps {
  courseTitle?: string;
  courseId?: string;
  // biome-ignore  lint/suspicious/noExplicitAny: <no explanation>
  transformedStructure?: any;
  isEnrolled?: boolean;
}

/**
 * Standalone navigation bar that doesn't depend on CourseWatchingContext
 * This allows it to be used in the parent layout
 */
const LectureNav = memo(function LectureNav({
  courseTitle = 'Course',
  courseId,
  transformedStructure,
  isEnrolled,
}: LectureNavProps) {
  const { user } = useSession();
  const pathname = usePathname();

  // Get progress data using the enhanced hook that considers course structure and enrollment status
  const { completedLessons, totalLessons, progressPercentage } =
    useCourseProgressStats(courseId, transformedStructure, isEnrolled);

  // Create sign-in URL with callback
  const signInUrl = `/sign-in?callbackUrl=${encodeURIComponent(pathname)}`;

  return (
    <div className="flex w-full items-center justify-between bg-themeBlack px-4 py-2 sm:px-8">
      <div className="flex items-center gap-5">
        {/* Back button */}
        <Link href="/courses">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 border border-white/20 text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white"
            aria-label="Back to courses"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>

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
        {/* Review Button - Only show for enrolled users */}
        {user && isEnrolled && courseId && (
          <ReviewButton
            courseId={courseId}
            courseTitle={courseTitle}
            variant="outline"
            size="sm"
            className="hidden sm:flex"
            mode="add-only"
            showRatingInButton={true}
          />
        )}
        {user && isEnrolled && (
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
          <Link href={signInUrl}>
            <Button
              variant="ghost"
              className="group relative h-10 rounded-full border border-border px-4 py-2 font-medium text-muted-foreground text-sm transition hover:border-foreground/20 hover:bg-foreground/5 hover:bg-transparent hover:text-foreground"
            >
              <User className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">Login</span>
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
});

export default LectureNav;
