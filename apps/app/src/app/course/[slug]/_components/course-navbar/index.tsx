import { UserWidget } from '@/components/global/user-widget';
import { LearnifyLogo } from '@/icons';
import Link from 'next/link';

const CourseNav = () => {
  return (
    <div className="container sticky top-0 z-50 flex w-full items-center justify-between py-5">
      <Link href="/">
        <div className="flex items-center gap-2">
          <LearnifyLogo />
          <p className="hidden font-bold text-sm sm:block sm:text-2xl">
            learnify
          </p>
        </div>
      </Link>
      <UserWidget />
    </div>
  );
};

export default CourseNav;
