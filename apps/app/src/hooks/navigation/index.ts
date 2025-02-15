import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export const useNavigation = () => {
  const pathName = usePathname();
  const [section, setSection] = useState<string>(pathName);

  useEffect(() => {
    setSection(pathName);
  }, [pathName]);

  const onSetSection = (page: string) => setSection(page);

  return {
    section,
    onSetSection,
  };
};
