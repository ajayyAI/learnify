import type { Content, ContentState } from './content';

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
  description?: string | null;
  parentId?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

// Course Instructor
export interface CourseInstructor {
  id: string;
  instructorId: string;
  courseId: string;
  bio: string | null;
  title: string | null;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Section Interface
export interface Section {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  position: number;
  contents?: Content[];
  createdAt?: Date;
  updatedAt?: Date;
}

// Course Interface
export interface Course {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  categoryId: number;
  price: number;
  status: ContentState;
  discountPrice?: number | null;
  level: CourseLevel;
  learningGoals?: string[];
  requirements?: string[];
  thumbnailId?: string | null;
  previewVideoId?: string | null;
  instructors?: CourseInstructor[];
  sections?: Section[];
  createdAt: Date;
  updatedAt: Date;
}

// Response and Params
export interface CourseListResponse {
  items: Course[];
  total: number;
}

export interface GetCoursesParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  category?: string;
  level?: CourseLevel;
  status?: ContentState;
  minPrice?: number;
  maxPrice?: number;
}

// Create course data
export interface CreateCourseData {
  title: string;
  categoryId: number;
  subtitle?: string | null;
  description?: string | null;
  price?: number;
  discountPrice?: number | null;
  level?: CourseLevel;
  learningGoals?: string[];
  requirements?: string[];
  thumbnailId?: string | null;
  previewVideoId?: string | null;
}

// Update course data
export interface UpdateCourseData extends Partial<CreateCourseData> {
  instructors?: {
    instructorId: string;
    bio?: string | null;
    title?: string | null;
    featured?: boolean;
  }[];
}

// Section operations
export interface CreateSectionData {
  title: string;
  description?: string | null;
}

export interface UpdateSectionData extends Partial<CreateSectionData> {}

// Reorder operations
export interface ReorderSectionData {
  sourceSectionId: string;
  targetSectionId: string;
  position: 'before' | 'after';
}

export interface ReorderContentData {
  sourceContentId: string;
  targetContentId: string;
  position: 'before' | 'after';
}
