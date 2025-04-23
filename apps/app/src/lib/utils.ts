import { ContentType, CourseLevel } from '@learnify/types';

export interface LessonWithDuration {
  id: string;
  title: string;
  contentType: ContentType;
  durationSeconds?: number | null;
  isFreePreview?: boolean;
}

export const truncateString = (string: string) => {
  return `${string.slice(0, 60)}...`;
};

export const calculateDiscountPercentage = (
  price: number | null,
  discountPrice: number | null
): number | null => {
  if (!price || !discountPrice) {
    return null;
  }

  if (price <= 0 || discountPrice <= 0) {
    return null;
  }

  return Math.round(((price - discountPrice) / price) * 100);
};

export const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
};

export const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

export const getSectionTotalDuration = (
  lessons: LessonWithDuration[]
): number =>
  lessons.reduce((acc, lesson) => {
    if (
      (lesson.contentType === ContentType.VIDEO ||
        lesson.contentType === ContentType.DOCUMENT) &&
      typeof lesson.durationSeconds === 'number'
    ) {
      return acc + lesson.durationSeconds;
    }
    return acc;
  }, 0);

export const renderContentDuration = (
  lesson: LessonWithDuration
): string | null => {
  if (
    (lesson.contentType === ContentType.VIDEO ||
      lesson.contentType === ContentType.DOCUMENT) &&
    typeof lesson.durationSeconds === 'number'
  ) {
    return formatTime(lesson.durationSeconds);
  }
  return null;
};

export function getCourseLevelLabel(level: CourseLevel): string {
  const labels = {
    [CourseLevel.BEGINNER]: 'Beginner',
    [CourseLevel.INTERMEDIATE]: 'Intermediate',
    [CourseLevel.ADVANCED]: 'Advanced',
    [CourseLevel.ALL_LEVELS]: 'All Levels',
  };

  return labels[level] || level;
}
