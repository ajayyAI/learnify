import type { EnrolledCourse } from '@/hooks/student';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';

interface EnrolledCourseCardProps {
  course: EnrolledCourse;
}
const EnrolledCourseCard = ({ course }: EnrolledCourseCardProps) => {
  const progress = course.progressPercentage;
  const instructorName =
    course.instructors?.[0]?.instructor?.name || 'Unknown Instructor';

  const statusText = progress === 0 ? 'START COURSE' : `${progress}% complete`;
  const statusClass =
    progress === 0 ? 'text-purple-400 font-semibold' : 'text-gray-400';

  return (
    <Link href={`/course/${course.slug}`} className="block">
      <Card className="min-h-[220px] w-full overflow-hidden rounded-lg border bg-themeGray/30 shadow-md transition-shadow duration-300 hover:bg-themeGray/50 hover:shadow-lg">
        <div className="relative aspect-video w-full">
          <Image
            src={course.thumbnailUrl || ''}
            alt={course.title}
            fill
            className="object-cover"
          />
        </div>

        <CardContent className="flex h-[calc(100%-8rem)] flex-col justify-between p-3">
          <div>
            <CardHeader className="p-0">
              <CardTitle className="font-semibold text-base text-white">
                {course.title}
              </CardTitle>
            </CardHeader>
            <p className="mt-1 text-sm text-white">{instructorName}</p>
          </div>
          <div className={`mt-2 text-xs ${statusClass}`}>{statusText}</div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default EnrolledCourseCard;
