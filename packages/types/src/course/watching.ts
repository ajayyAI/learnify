import type { ContentType, CourseLevel, PublishStatus } from './course';

/**
 * Course access status enum
 */
export enum CourseAccessStatus {
  ENROLLED = 'ENROLLED',
  NOT_ENROLLED = 'NOT_ENROLLED',
}

/**
 * Lesson access status enum
 */
export enum LessonAccessStatus {
  FULL_ACCESS = 'FULL_ACCESS',
  PREVIEW_ACCESS = 'PREVIEW_ACCESS',
  LOCKED = 'LOCKED',
}

/**
 * Enrollment status enum for watching experience
 */
export enum EnrollmentStatus {
  ENROLLED = 'ENROLLED',
  NOT_ENROLLED = 'NOT_ENROLLED',
}

/**
 * Course metadata interface - lightweight course information
 */
export interface CourseMetadata {
  id: string;
  title: string;
  slug: string;
  status: PublishStatus;
  thumbnailUrl?: string;
  accessStatus: CourseAccessStatus;
}

/**
 * Course details interface - comprehensive course information
 */
export interface CourseDetails {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  slug: string;
  status: PublishStatus;
  price: string;
  salePrice: string | null;
  language: string;
  level: CourseLevel;
  durationSeconds: number;
  averageRating: number;
  reviewCount: number;
  enrollmentCount: number;
  lastContentUpdateAt: string | null;
  learningObjectives: string[];
  prerequisites: string[];
  lessonCount: number;
  salePriceEndDate: string | null;
  category: {
    id: string;
    name: string;
  };
  thumbnailUrl?: string;
  promoVideo?: {
    id: string;
    muxPlaybackId: string | null;
  } | null;
  instructors: {
    instructor: {
      id: string;
      name: string;
      image?: string | null;
      headline?: string | null;
      bio?: string | null;
    };
  }[];
  chapterCount: number;
  videoLessonCount: number;
  documentLessonCount: number;
  totalVideoSeconds: number;
}

/**
 * Lesson progress data interface
 */
export interface LessonProgressData {
  isCompleted: boolean;
  lastPosition: number;
  progressPercentage: number;
  progressUpdatedAt: string;
  timeSpentSeconds: number;
  watchedSeconds: number;
}

/**
 * Media asset data interface for watching experience
 */
export interface MediaAssetData {
  id: string;
  muxPlaybackId: string | null;
  status: string;
}

/**
 * Resource data interface for watching experience
 */
export interface ResourceData {
  id: string;
  title: string;
  resourceType: string;
  assetId: string | null;
  externalUrl: string | null;
}

/**
 * Lesson summary interface - lightweight lesson information for course structure
 */
export interface LessonSummary {
  id: string;
  title: string;
  displayOrder: number;
  durationSeconds?: number | null;
  isFreePreview: boolean;
  contentType: ContentType;
  accessStatus: LessonAccessStatus;
  isLocked: boolean;
  progress?: {
    isCompleted: boolean;
    progressPercentage: number;
  };
  resources?: ResourceData[];
}

/**
 * Chapter summary interface - lightweight chapter information for course structure
 */
export interface ChapterSummary {
  id: string;
  title: string;
  displayOrder: number;
  description?: string | null;
  lessons: LessonSummary[];
}

/**
 * Lesson details interface - comprehensive lesson information
 */
export interface LessonDetails {
  id: string;
  title: string;
  displayOrder: number;
  durationSeconds?: number | null;
  isFreePreview: boolean;
  contentType: ContentType;
  mediaAsset?: MediaAssetData | null;
  content?: {
    format?: string;
    body?: string;
  } | null;
  resources?: ResourceData[];
  accessStatus: LessonAccessStatus;
  isLocked: boolean;
  progress?: LessonProgressData;
}

/**
 * Course structure interface - chapters and lessons structure
 */
export interface CourseStructure {
  courseId: string;
  accessStatus: CourseAccessStatus;
  chapters: ChapterSummary[];
}

/**
 * User progress interface
 */
export interface UserProgress {
  enrollmentId?: string;
  courseId: string;
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
  lastAccessedAt: string;
  lastLessonId?: string | null;
  enrolledAt?: string;
  completedAt?: string | null;
  expiresAt?: string | null;
}

/**
 * Lesson progress update request interface
 */
export interface UpdateLessonProgressRequest {
  isCompleted?: boolean;
  lastPositionSeconds?: number;
  progressPercentage?: number;
  timeSpentSeconds?: number;
  watchedSeconds?: number;
}

/**
 * Lesson progress update response interface
 */
export interface UpdateLessonProgressResponse {
  id: string;
  isCompleted: boolean;
  progressPercentage: number;
  lastPositionSeconds: number;
  timeSpentSeconds: number;
  watchedSeconds: number;
  updatedAt: string;
  completedAt: string | null;
}
