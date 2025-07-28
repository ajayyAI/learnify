import { Resource } from './resource';

export enum CourseAccessStatus {
  ENROLLED = 'ENROLLED',
  NOT_ENROLLED = 'NOT_ENROLLED',
}

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  ALL_LEVELS = 'ALL_LEVELS',
}

export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

export enum PublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Course chapter with lessons for API responses
 */
export interface CourseChapterWithLessons {
  id: string;
  title: string;
  description: string | null;
  displayOrder: number;
  lessons: {
    id: string;
    title: string;
    description: string | null;
    displayOrder: number;
    durationSeconds: number;
    isFreePreview: boolean;
    contentType: ContentType;
    isCompleted?: boolean;
    resources?: Resource[];
  }[];
}

/**
 * Course with relations for database queries
 */
export interface CourseWithRelations {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  slug: string;
  status: PublishStatus;
  price: number | string;
  salePrice: number | string | null;
  language: string;
  level: CourseLevel;
  durationSeconds: number;
  averageRating: number;
  reviewCount: number;
  enrollmentCount: number;
  lastContentUpdateAt: string | Date | null;
  learningObjectives: string[] | null;
  prerequisites: string[] | null;
  lessonCount: number;
  salePriceEndDate: string | Date | null;
  category: {
    id: string;
    name: string;
  };
  instructors?: {
    instructor: {
      id: string;
      name: string;
      image: string | null;
      headline: string | null;
      bio: string | null;
    };
  }[];
  thumbnail?: {
    id: string;
    objectKey: string;
  } | null;
  promoVideo?: {
    id: string;
    muxPlaybackId: string | null;
  } | null;
  chapters?: CourseChapterWithLessons[];
}

/**
 * Transformed course with additional metadata for API responses
 */
export interface TransformedCourse
  extends Omit<CourseWithRelations, 'thumbnail' | 'chapters'> {
  thumbnailUrl?: string;
  thumbnail?: {
    id: string;
    objectKey: string;
  } | null;
  chapterCount: number;
  totalLessonCount: number;
  videoLessonCount: number;
  documentLessonCount: number;
  totalDurationSeconds: number;
  chapters?: CourseChapterWithLessons[];
  accessStatus?: CourseAccessStatus;
}
