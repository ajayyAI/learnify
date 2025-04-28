import { ContentType, CourseLevel } from '@learnify/types';
import {
  format as dfFormat,
  formatDuration as dfFormatDuration,
  intervalToDuration,
} from 'date-fns';

const HOURS_REGEX = /hours?/;
const MINUTES_REGEX = /minutes?/;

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

export const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return '0m';
  
  if (seconds < 60) return '1m';
  
  const duration = intervalToDuration({ start: 0, end: seconds * 1000 });
  const formatted = dfFormatDuration(duration, {
    format: ['hours', 'minutes'],
    zero: false,
    delimiter: ' ',
  });
  
  if (!formatted.trim()) return '1m';
  
  return formatted
    .replace(HOURS_REGEX, 'h')
    .replace(MINUTES_REGEX, 'm');
};

export const formatTime = (seconds: number): string =>
  dfFormat(new Date(seconds * 1000), 'mm:ss');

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

export const getVideoSectionTotalDuration = (
  lessons: LessonWithDuration[]
): number =>
  lessons.reduce((acc, lesson) => {
    if (
      lesson.contentType === ContentType.VIDEO &&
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
    return formatDuration(lesson.durationSeconds);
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
