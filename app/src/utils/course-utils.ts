import { ContentType, CourseLevel } from '@/types';
import {
  format as dfFormat,
  formatDuration as dfFormatDuration,
  intervalToDuration,
} from 'date-fns';

const HOURS_REGEX = /hours?/;
const MINUTES_REGEX = /minutes?/;

// Duration parsing regex patterns (moved to top level for performance)
const HOURS_PATTERN = /(\d+)h/;
const MINUTES_PATTERN = /(\d+)m/;
const SECONDS_PATTERN = /(\d+)s/;
const NUMERIC_ONLY_PATTERN = /^\d+$/;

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

  return formatted.replace(HOURS_REGEX, 'h').replace(MINUTES_REGEX, 'm');
};

/**
 * Parse duration strings from server response (e.g., "2m", "1h 30m", "45s")
 * @param durationStr - Duration string to parse
 * @returns Duration in seconds
 */
export const parseDurationToSeconds = (durationStr: string): number => {
  if (!durationStr || durationStr.trim() === '') return 0;

  let totalSeconds = 0;

  // Handle formats like "1h", "2h" - hours
  const hoursMatch = durationStr.match(HOURS_PATTERN);
  if (hoursMatch) {
    totalSeconds += Number.parseInt(hoursMatch[1], 10) * 3600;
  }

  // Handle formats like "2m", "10m", "30m" - minutes
  const minutesMatch = durationStr.match(MINUTES_PATTERN);
  if (minutesMatch) {
    totalSeconds += Number.parseInt(minutesMatch[1], 10) * 60;
  }

  // Handle formats like "30s", "45s" - seconds
  const secondsMatch = durationStr.match(SECONDS_PATTERN);
  if (secondsMatch) {
    totalSeconds += Number.parseInt(secondsMatch[1], 10);
  }

  // Handle edge case where duration is just a number (assume minutes)
  if (totalSeconds === 0 && NUMERIC_ONLY_PATTERN.test(durationStr.trim())) {
    totalSeconds = Number.parseInt(durationStr.trim(), 10) * 60;
  }

  return totalSeconds;
};

export const formatTime = (seconds: number): string =>
  dfFormat(new Date(seconds * 1000), 'mm:ss');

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

export function getCourseLevelLabel(level: CourseLevel): string {
  const labels = {
    [CourseLevel.BEGINNER]: 'Beginner',
    [CourseLevel.INTERMEDIATE]: 'Intermediate',
    [CourseLevel.ADVANCED]: 'Advanced',
    [CourseLevel.ALL_LEVELS]: 'All Levels',
  };

  return labels[level] || level;
}
