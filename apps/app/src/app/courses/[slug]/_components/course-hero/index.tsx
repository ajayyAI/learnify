'use client';

import { useCourse } from '@/hooks/courses';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Clock, Globe, Subtitles } from 'lucide-react';
import Link from 'next/link';
import { MobileCourseInfo } from './course-info-mobile';

interface CourseHeroProps {
  slug: string;
}

export function CourseHero({ slug }: CourseHeroProps) {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;

  if (isLoading || !course) {
    return <div>Loading...</div>;
  }

  const updatedAt = course.updatedAt ? new Date(course.updatedAt) : new Date();
  const formattedDate = updatedAt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex-1">
      <MobileCourseInfo course={course} />
      <div className="hidden lg:block">
        <Badge>{course.category.name}</Badge>
        <h1 className="my-4 font-bold text-4xl text-white">{course.title}</h1>
        <p className="mb-6 font-medium text-gray-200 text-xl">
          {course.subtitle}
        </p>
        <div className="space-y-4 text-gray-300 text-sm">
          <div>
            Created by&nbsp;
            {course.instructors?.map((instructor, i) => (
              <Link
                key={instructor.instructorId}
                href="#"
                className="text-purple-400 hover:text-purple-300"
              >
                <span>
                  {instructor.instructor.name}
                  {i < course.instructors.length - 1 && ', '}
                </span>
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <span>Last updated {formattedDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-gray-400" />
              <span>
                {course.language === 'en' ? 'English' : course.language}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Subtitles className="h-4 w-4 text-gray-400" />
              <span>{course.language === 'en' ? 'English [CC]' : '[CC]'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
