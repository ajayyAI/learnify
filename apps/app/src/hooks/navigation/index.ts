import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

function getBaseSection(path: string | null): string {
  if (!path) return '/';
  const segs = path.split('/').filter(Boolean);
  if (segs[0] === 'course' || segs[0] === 'lecture') {
    return '/courses';
  }
  return segs.length > 0 ? `/${segs[0]}` : '/';
}

export const useNavigation = () => {
  const pathname = usePathname();
  const [section, setSection] = useState<string>(() =>
    getBaseSection(pathname)
  );

  useEffect(() => {
    setSection(getBaseSection(pathname));
  }, [pathname]);

  return { section };
};
