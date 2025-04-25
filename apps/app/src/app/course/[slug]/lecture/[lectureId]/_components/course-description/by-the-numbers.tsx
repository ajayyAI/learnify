import { formatDuration, getCourseLevelLabel } from '@/lib/utils';
import type {
  CourseWatchingData,
  CourseWatchingResponse,
} from '@learnify/types';

interface ByTheNumbersProps {
  course: CourseWatchingData;
  chapters: CourseWatchingResponse['chapters'];
}

export function ByTheNumbers({ course, chapters }: ByTheNumbersProps) {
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
