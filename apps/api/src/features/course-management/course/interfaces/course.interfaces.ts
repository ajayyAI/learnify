import {
  ContentType,
  Course,
  CourseLevel,
  Enrollment,
  PublishStatus,
} from "@prisma/client";

interface InstructorData {
  id: string;
  name: string;
  image: string | null;
  bio: string | null;
  headline: string | null;
}

/**
 * Interface for course validation results
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Interface for course metrics
 */
export interface CourseMetrics {
  totalDurationSeconds: number;
  totalLessonCount: number;
}

/**
 * Interface for course search parameters
 */
export interface CourseSearchParams {
  categoryId?: string;
  creatorId?: string;
  level?: CourseLevel;
  status?: PublishStatus;
  searchTerm?: string;
}

/**
 * Interface for dependency count when checking course dependencies
 */
export interface DependencyCount {
  activeEnrollments?: number;
  pendingPayments?: number;
}

export class CourseStatusResponse {
  course: Course;
  previousStatus: PublishStatus;
  statusChangedAt: Date;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// ** course watching section

/**
 * Course access status enum
 */
export enum CourseAccessStatus {
  ENROLLED = "ENROLLED",
  NOT_ENROLLED = "NOT_ENROLLED",
}

/**
 * Lesson access status enum
 */
export enum LessonAccessStatus {
  FULL_ACCESS = "FULL_ACCESS",
  PREVIEW_ACCESS = "PREVIEW_ACCESS",
  LOCKED = "LOCKED",
}

/**
 * Lesson progress interface
 */
export interface LessonProgressData {
  isCompleted: boolean;
  lastPosition: number;
  progressUpdatedAt: string;
  progressPercentage: number;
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
  mediaAsset?: {
    id: string;
    muxPlaybackId: string | null;
    status: string;
  } | null;
  resources?: {
    id: string;
    assetId: string | null;
    externalUrl: string | null;
    resourceType: string;
    title: string;
  }[];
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
  lessons: LessonWithAccessControl[];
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
  level: string;
  durationSeconds: number;
  averageRating: number;
  reviewCount: number;
  enrollmentCount: number;
  lastContentUpdateAt: string | null;
  learningObjectives: string[];
  prerequisites: string[];
  lessonCount: number;
  salePriceEndDate: string | null;
  instructors: Array<{
    instructor: InstructorData;
  }>;
  category: {
    id: string;
    name: string;
  };
  thumbnailUrl?: string;
  promoVideo?: {
    id: string;
    muxPlaybackId: string | null;
  } | null;
  chapterCount: number;
  videoLessonCount: number;
  documentLessonCount: number;
  totalVideoSeconds: number;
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
  enrollment?: Enrollment;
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
  updatedAt: Date;
  completedAt: Date | null;
}
