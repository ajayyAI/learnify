'use client';

import { UserWidget } from '@/components/global/user-widget';
import { useCourse } from '@/hooks/courses';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';

interface LectureNavProps {
  slug: string;
}

const LectureNav = ({ slug }: LectureNavProps) => {
  const { data } = useCourse(slug);
  const { user } = useSession();
  const courseTitle = data?.course?.title || 'Course';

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
