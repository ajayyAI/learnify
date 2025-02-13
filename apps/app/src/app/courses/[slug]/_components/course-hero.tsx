'use client';

import { useCourse } from '@/hooks/courses';

interface CourseHeroProps {
  slug: string;
}

export function CourseHero({ slug }: CourseHeroProps) {
  const { data: course, isLoading } = useCourse(slug);

  if (isLoading || !course) {
    return <div>Loading...</div>;
  }

  return <div>hero</div>;
}
