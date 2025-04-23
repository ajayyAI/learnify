'use client';

import { UserWidget } from '@/components/global/user-widget';
import { useCourseBySlug } from '@/hooks/course';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';

interface LectureNavProps {
  slug: string;
}

const LectureNav = ({ slug }: LectureNavProps) => {
  const {
    data: course,
    isLoading,
    error,
  } = useCourseBySlug({ slug, options: { includeRelations: true } });
  const { user } = useSession();
  const courseTitle = course?.title || 'Course';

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
      {user ? (
        <UserWidget />
      ) : (
        <Link href="/sign-in">
          <Button variant="outline">Login</Button>
        </Link>
      )}
    </div>
  );
};

export default LectureNav;
