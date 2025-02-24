'use client';

import { formatDuration, getCourseLevelLabel } from '@/lib/utils';
import type { TCourse } from '@learnify/types';

interface ByTheNumbersProps {
  course: TCourse;
}

export function ByTheNumbers({ course }: ByTheNumbersProps) {
  const totalLectures = course.sections.reduce(
    (acc, section) => acc + section.contents.length,
    0
  );
  return (
    <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
      <div>Skill level: {getCourseLevelLabel(course.level)}</div>
      <div>Students: {course.enrollmentCount?.toLocaleString()}</div>
      <div>
        Languages: {course.language === 'en' ? 'English' : course.language}
      </div>
      <div>Captions: Yes</div>
      <div>Lectures: {totalLectures}</div>
      <div>Video: {formatDuration(course.totalDuration)}</div>
    </div>
  );
}
