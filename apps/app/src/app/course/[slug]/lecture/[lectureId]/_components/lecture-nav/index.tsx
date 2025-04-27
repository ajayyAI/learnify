'use client';

import { UserWidget } from '@/components/global/user-widget';
import { useCourseWatching } from '@/hooks/course-watching';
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

interface LectureNavProps {
  slug: string;
}

/**
 * Navigation bar for the lecture viewing experience
 */
export default function LectureNav({ slug }: LectureNavProps) {
  const { user } = useSession();

  const { metadata, progress, isLoading, error } = useCourseWatching(slug);

  const courseTitle = metadata?.title || 'Course';
  const completed = progress?.completedLessons ?? 0;
  const total = progress?.totalLessons ?? 0;
  const percentage = progress?.progressPercentage ?? 0;

  if (isLoading) {
    return (
      <div className="flex w-full items-center justify-between bg-themeBlack px-4 py-2 sm:px-8">
        <div className="flex items-center gap-5">
          <LearnifyLogo />
        </div>
      </div>
    );
  }

  if (error) {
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
        {!isLoading && !error && user && (
          <div className="flex items-center gap-0">
            {/* Enlarged circle progress */}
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
                  stroke="#9333EA" /* Direct hex color for purple-600 */
                  strokeWidth="4"
                  strokeDasharray={`${percentage}, 100`}
                  fill="none"
                />
              </svg>
            </div>
            {/* Dropdown trigger */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  className="p-2 text-white hover:bg-transparent focus:bg-transparent focus:outline-none focus:ring-0"
                  aria-label="Your progress"
                >
                  <span className="hidden text-sm md:inline">
                    Your progress
                  </span>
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
}
