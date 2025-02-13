import type { TCourse } from '@learnify/types';
import {
  BookOpen,
  FileVideo,
  ShieldCheck,
  TableOfContents,
} from 'lucide-react';

const formatDuration = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}h ${minutes}m ${seconds}s`;
};

const CourseIncludes = ({ course }: { course: TCourse }) => {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-white">This course includes:</h3>
      <ul className="space-y-2 text-gray-300 text-sm">
        <li className="flex items-center gap-2">
          <FileVideo className="h-4 w-4" />
          <span>
            {formatDuration(course.totalDuration)} on-demand video content
          </span>
        </li>
        <li className="flex items-center gap-2">
          <TableOfContents className="h-4 w-4" />
          <span>{course.sections?.length} sections</span>
        </li>
        <li className="flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          <span>{course.totalLectures} lectures</span>
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          <span>Certificate of completion</span>
        </li>
      </ul>
    </div>
  );
};

export default CourseIncludes;
