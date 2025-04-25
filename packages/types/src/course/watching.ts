import type { ContentType, CourseLevel, PublishStatus } from './course';

export enum EnrollmentStatus {
  ENROLLED = 'ENROLLED',
  NOT_ENROLLED = 'NOT_ENROLLED',
}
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
 * Resource data interface for watching experience
 */
export interface WatchingResourceData {
  id: string;
  title: string;
  resourceType: string;
  assetId: string | null;
  externalUrl: string | null;
}

/**
 * Media asset data interface for watching experience
 */
export interface WatchingMediaAssetData {
  id: string;
  muxPlaybackId: string | null;
  status: string;
}

/**
 * Lesson with access control interface
 */
export interface LessonWithAccessControl {
  id: string;
  title: string;
  displayOrder: number;
  durationSeconds?: number | null;
  isFreePreview: boolean;
  contentType: ContentType;
  mediaAssetId?: string | null;
  mediaAsset?: WatchingMediaAssetData | null;
  content?: {
    format?: string;
    body?: string;
  } | null;
  resources?: WatchingResourceData[];
  accessStatus: LessonAccessStatus;
  isLocked: boolean;
  progress?: LessonProgressData;
}

/**
 * Chapter with access-controlled lessons
 */
export interface ChapterWithAccessControl {
  id: string;
  title: string;
  displayOrder: number;
  description?: string | null;
  lessons: LessonWithAccessControl[];
}

/**
 * Course category data interface for watching experience
 */
export interface WatchingCategoryData {
  id: string;
  name: string;
}

/**
 * Instructor data interface for watching experience
 */
export interface WatchingInstructorData {
  id: string;
  name: string;
  image?: string | null;
  headline?: string | null;
  bio?: string | null;
}

/**
 * Course data for watching interface
 */
export interface CourseWatchingData {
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
  category: WatchingCategoryData;
  thumbnailUrl?: string;
  promoVideo?: {
    id: string;
    muxPlaybackId: string | null;
  } | null;
  instructors: { instructor: WatchingInstructorData }[];
  chapterCount: number;
  videoLessonCount: number;
  documentLessonCount: number;
  totalVideoSeconds: number;
}

/**
 * Enrollment data for watching interface
 */
export interface WatchingEnrollmentData {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  progressPercentage: number;
  lastLessonId: string | null;
  enrolledAt: string;
  updatedAt: string;
  completedAt: string | null;
  expiresAt: string | null;
  lastAccessedAt: string;
}

/**
 * Course watching progress interface
 */
export interface WatchingProgress {
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
  lastAccessedAt: string;
}

/**
 * Complete course watching response interface
 */
export interface CourseWatchingResponse {
  course: CourseWatchingData;
  chapters: ChapterWithAccessControl[];
  accessStatus: CourseAccessStatus;
  enrollment?: WatchingEnrollmentData;
  progress?: WatchingProgress;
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
