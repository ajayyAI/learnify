import type { Course, TransformedCourse } from '@/types';
import { formatDuration } from '@/utils';
import {
  Award,
  BookOpen,
  Clock,
  Download,
  Film,
  InfinityIcon,
  Monitor,
} from 'lucide-react';

interface CourseIncludesProps {
  course: TransformedCourse | Course;
}

const CourseIncludes = ({ course }: CourseIncludesProps) => {
  const videoLessonCount =
    'videoLessonCount' in course && course.videoLessonCount !== undefined
      ? course.videoLessonCount
      : course.lessonCount || 0;

  const documentLessonCount =
    'documentLessonCount' in course && course.documentLessonCount !== undefined
      ? course.documentLessonCount
      : 0;

  const totalDurationSeconds =
    'totalDurationSeconds' in course &&
    course.totalDurationSeconds !== undefined
      ? course.totalDurationSeconds
      : (course.durationSeconds ?? 0);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-white">This course includes:</h3>
      <ul className="space-y-3 text-gray-300 text-sm">
        <li className="flex items-center gap-3">
          <Film className="h-4 w-4 text-gray-400" />
          <span>{videoLessonCount} video lectures</span>
        </li>
        {documentLessonCount > 0 && (
          <li className="flex items-center gap-3">
            <BookOpen className="h-4 w-4 text-gray-400" />
            <span>{documentLessonCount} reading materials</span>
          </li>
        )}
        <li className="flex items-center gap-3">
          <Clock className="h-4 w-4 text-gray-400" />
          <span>{formatDuration(totalDurationSeconds)} total content</span>
        </li>
        <li className="flex items-center gap-3">
          <InfinityIcon className="h-4 w-4 text-gray-400" />
          <span>Full lifetime access</span>
        </li>
        <li className="flex items-center gap-3">
          <Monitor className="h-4 w-4 text-gray-400" />
          <span>Access on mobile and desktop</span>
        </li>
        <li className="flex items-center gap-3">
          <Download className="h-4 w-4 text-gray-400" />
          <span>Downloadable resources</span>
        </li>
        <li className="flex items-center gap-3">
          <Award className="h-4 w-4 text-gray-400" />
          <span>Certificate of completion</span>
        </li>
      </ul>
    </div>
  );
};

export default CourseIncludes;
