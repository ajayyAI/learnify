import type { PaginationMeta } from '../api';
import type { User } from '../auth';
import type { Asset } from '../media';

export enum ContentState {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  UNPUBLISHED = 'UNPUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  ALL_LEVELS = 'ALL_LEVELS',
}

// Course Category
export interface CourseCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// Course Instructor
export interface CourseInstructor {
  id: string;
  bio?: string;
  title?: string;
  featured: boolean;
  instructor: User;
}

// Course Interface
export interface Course {
  id: string;
  categoryId: number;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  status: ContentState;
  price: string; // Decimal as string
  discountPrice?: string;
  language: string;
  level: CourseLevel;
  learningGoals: string[];
  requirements: string[];
  thumbnailId?: string;
  previewVideoId?: string;
  totalDuration: number;
  totalLectures: number;
  enrollmentCount: number;
  rating: number;
  metadata?: Record<string, unknown>;

  // Relationships
  category: CourseCategory;
  instructors: CourseInstructor[];
  thumbnail?: Asset;
  previewVideo?: Asset;

  // Audit Trails
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  deletedAt?: string;
}

// Response and Params
export interface CourseListResponse {
  items: Course[];
  meta?: PaginationMeta;
}

export interface GetCoursesParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  category?: string;
  level?: string;
  language?: string;
  minPrice?: number;
  maxPrice?: number;
}
