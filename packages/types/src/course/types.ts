import type { PaginationMeta } from '../api';

export enum CourseLevel {
  ALL_LEVELS = 'ALL_LEVELS',
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface CourseCategory {
  id: number;
  name: string;
  slug: string;
}

export interface CourseInstructor {
  id: string;
  name: string;
  email: string;
}

export interface Asset {
  id: string;
  url: string;
  type: string;
}

export interface Course {
  id: string;
  instructorId: string;
  categoryId: number;
  title: string;
  slug: string;
  description: string;
  whatYouLearn: string[];
  requirements: string[];
  thumbnailAssetId?: string;
  previewVideoAssetId?: string;
  price: number;
  discountedPrice?: number;
  status: CourseStatus;
  language: string;
  level: CourseLevel;
  estimatedDuration?: number;
  enrollmentCount: number;

  // Relationships
  instructor: CourseInstructor;
  category: CourseCategory;
  thumbnail?: Asset;
  previewVideo?: Asset;

  // Audit Trails
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  deletedAt?: string;
}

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
