'use client';

import { formatDuration, getCourseLevelLabel } from '@/lib/utils';
import type { TransformedCourse } from '@learnify/types';

interface ByTheNumbersProps {
  course: TransformedCourse;
}

export function ByTheNumbers({ course }: ByTheNumbersProps) {
  const chapters = course.chapters ?? [];
  const totalLectures = chapters.reduce(
    (acc, chapter) => acc + (chapter.lessons?.length || 0),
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
      <div>Video: {formatDuration(course.durationSeconds)}</div>
    </div>
  );
}
