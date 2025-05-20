import { formatDuration, getCourseLevelLabel } from '@/utils';
import type { CourseDetails, CourseStructure } from '@learnify/types';
import {
  BookOpen,
  Clock,
  GraduationCap,
  Languages,
  Layers,
  Users,
  Video,
} from 'lucide-react';
import { memo, useMemo } from 'react';

interface ByTheNumbersProps {
  course: CourseDetails;
  chapters: CourseStructure['chapters'];
}

export const ByTheNumbers = memo(function ByTheNumbers({
  course,
  chapters,
}: ByTheNumbersProps) {
  // Memoize total lectures calculation to prevent recalculation on re-renders
  const totalLectures = useMemo(
    () =>
      chapters.reduce(
        (acc, chapter) => acc + (chapter.lessons?.length || 0),
        0
      ),
    [chapters]
  );

  // Memoize stats array to prevent recreation on re-renders
  const stats = useMemo(
    () => [
      {
        icon: <GraduationCap className="h-6 w-6 text-purple-500" />,
        label: 'Skill Level',
        value: getCourseLevelLabel(course.level),
      },
      {
        icon: <Users className="h-6 w-6 text-purple-500" />,
        label: 'Students',
        value: course.enrollmentCount?.toLocaleString() || '0',
      },
      {
        icon: <Languages className="h-6 w-6 text-purple-500" />,
        label: 'Language',
        value: course.language === 'en' ? 'English' : course.language,
      },
      {
        icon: <Layers className="h-6 w-6 text-purple-500" />,
        label: 'Chapters',
        value: course.chapterCount.toString(),
      },
      {
        icon: <BookOpen className="h-6 w-6 text-purple-500" />,
        label: 'Lectures',
        value: totalLectures.toString(),
      },
      {
        icon: <Video className="h-6 w-6 text-purple-500" />,
        label: 'Video Content',
        value: formatDuration(course.durationSeconds),
      },
      {
        icon: <Clock className="h-6 w-6 text-purple-500" />,
        label: 'Total Duration',
        value: formatDuration(course.durationSeconds),
      },
    ],
    [
      course.level,
      course.enrollmentCount,
      course.language,
      course.chapterCount,
      totalLectures,
      course.durationSeconds,
    ]
  );

  return (
    <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 md:grid-cols-3">
      {stats.map((stat, index) => (
        <div key={index} className="flex items-start gap-3">
          <div className="mt-0.5 flex-shrink-0 rounded-full border border-purple-800 bg-purple-100 p-1.5 dark:bg-purple-950/30">
            {stat.icon}
          </div>
          <div>
            <p className="text-muted-foreground text-xs">{stat.label}</p>
            <p className="font-medium text-foreground">{stat.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
});
