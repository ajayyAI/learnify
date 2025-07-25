import type { VideoPlaybackData } from './asset';
import type { Resource } from './resource';
import type { CourseAccessStatus } from './watching';

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  ALL_LEVELS = 'ALL_LEVELS',
}

export enum ContentState {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

export enum AssetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export enum InstructorStatus {
  INVITED = 'INVITED',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  REMOVED = 'REMOVED',
}

export enum InstructorRole {
  LEAD = 'LEAD',
  CO_INSTRUCTOR = 'CO_INSTRUCTOR',
  TEACHING_ASSISTANT = 'TEACHING_ASSISTANT',
}

export enum PublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Lesson within a course chapter
 */
export interface CourseLesson {
  id: string;
  chapterId: string;
  title: string;
  description?: string | null;
  contentType: ContentType;
  displayOrder: number;
  status: PublishStatus;
  isFreePreview: boolean;
  content?: unknown;
  mediaAsset?: AssetSummary;
  durationSeconds?: number;
}

/**
 * Chapter within a course
 */
export interface CourseChapter {
  id: string;
  title: string;
  description?: string | null;
  displayOrder: number;
  lessons?: CourseLesson[];
}

/**
 * Course entity type definition based on Prisma schema
 */
export type Course = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  status: PublishStatus;
  categoryId: string;
  category: {
    id: string;
    name: string;
  };
  level: CourseLevel;
  language: string;
  price: number;
  salePrice?: string | null;
  salePriceEndDate?: string | null;
  learningObjectives?: string[];
  prerequisites?: string[];
  durationSeconds: number;
  lessonCount: number;
  enrollmentCount: number;
  averageRating: number;
  reviewCount: number;
  instructors: Array<{
    instructorId: string;
    status: InstructorStatus;
    role: InstructorRole;
    acceptedAt?: string | null;
    isFeatured?: boolean;
    displayOrder?: number;
    instructor: Instructor;
  }>;
  thumbnailId?: string | null;
  thumbnailUrl: string;
  promoVideoId?: string | null;
  promoVideo?: AssetSummary;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  lastContentUpdateAt?: string | null;
};

/**
 * Category entity type definition based on Prisma schema
 */
export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  courseCount: number;
  createdAt: string;
  updatedAt: string;
};

// =========================
export type Asset = {
  id: string;
  fileName: string;
  mimeType: string;
  duration: number;
  status: AssetStatus;
  type: string;
  createdAt: string;
  objectKey: string;
  fileSizeBytes: number;
  muxPlaybackId: string | null;
  isDownloadable: boolean;
  altText: string | null;
};

export type AssetSummary = Pick<
  Asset,
  | 'id'
  | 'fileName'
  | 'mimeType'
  | 'duration'
  | 'status'
  | 'type'
  | 'createdAt'
  | 'muxPlaybackId'
>;

// =========================
export type Instructor = {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
  socialLinks?: { [key: string]: string | undefined };
  website?: string;
};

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

/**
 * Lesson progress interface for tracking user progress
 */
export interface LessonProgress {
  id: string;
  enrollmentId: string;
  lessonId: string;
  userId: string;
  isCompleted: boolean;
  progressPercentage: number;
  lastPositionSeconds: number;
  createdAt: string | Date;
  completedAt: string | Date | null;
  updatedAt: string | Date;
}

// ================================
// ================================
export interface DocumentContent {
  format?: string;
  body?: string;
  readingTimeMinutes?: number;
  lastUpdated?: string;
  [key: string]: unknown;
}

export type VideoContent = VideoPlaybackData & AssetContent;

export type AssetContent = {
  duration: number;
  status: AssetStatus;
  createdAt: string;
  fileName: string;
  [key: string]: unknown;
};

export interface BaseCourseChapter {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  displayOrder: number;
  lessons?: BaseCourseLesson[];
}

export interface BaseCourseLesson {
  id: string;
  chapterId: string;
  title: string;
  description?: string;
  contentType: ContentType;
  content?: DocumentContent;
  displayOrder: number;
  durationSeconds?: number;
  isFreePreview: boolean;
  status?: PublishStatus;
  mediaAssetId?: string;
}

export type CourseQueryParams = {
  searchTerm?: string;
  status?: PublishStatus;
  level?: Course['level'];
  creatorId?: string;
  categoryId?: string;
  orderByDirection?: 'asc' | 'desc';
  orderByField?: string;
  take?: number;
  skip?: number;
};
