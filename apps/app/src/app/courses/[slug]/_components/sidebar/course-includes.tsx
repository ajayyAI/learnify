import { formatDuration } from '@/lib/utils';
import type { TCourse } from '@learnify/types';
import {
  BookOpen,
  FileVideo,
  ShieldCheck,
  TableOfContents,
} from 'lucide-react';

interface CourseIncludesProps {
  course: TCourse;
}

const CourseIncludes = ({ course }: CourseIncludesProps) => {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-base text-white">
        This course includes:
      </h3>
      <ul className="flex flex-col gap-4 text-foreground/70 md:gap-6">
        <li className="flex items-center gap-2">
          <FileVideo className="h-4 w-4" />
          <span className="text-sm sm:text-lg lg:text-sm">
            {formatDuration(course.totalDuration)} on-demand video content
          </span>
        </li>
        <li className="flex items-center gap-2">
          <TableOfContents className="h-4 w-4" />
          <span className="text-sm sm:text-lg lg:text-sm">
            {course.sections?.length} sections
          </span>
        </li>
        <li className="flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          <span className="text-sm sm:text-lg lg:text-sm">
            {course.totalLectures} lectures
          </span>
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-sm sm:text-lg lg:text-sm">
            Certificate of completion
          </span>
        </li>
      </ul>
    </div>
  );
};

export default CourseIncludes;
