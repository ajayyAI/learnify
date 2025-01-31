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
  createdAt?: Date;
  updatedAt?: Date;
}

// Course Instructor
export interface CourseInstructor {
  id: string;
  instructorId: string;
  bio: string;
  title: string;
  featured: boolean;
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
  meta: {
    page: number;
    limit: number;
    totalItems: number;
  };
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
    featured: boolean;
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

// Validation Rules
export const COURSE_VALIDATION_RULES = {
  // Section and Content Requirements
  MIN_SECTIONS: 2,
  MAX_SECTIONS: 20,
  MIN_CONTENTS_PER_SECTION: 1,
  MAX_CONTENTS_PER_SECTION: 50,
  MIN_TOTAL_CONTENTS: 5,
  MIN_TOTAL_DURATION: 30 * 60, // 30 minutes in seconds

  // Preview Content Limits
  PREVIEW_CONTENT_LIMIT: 3,
  PREVIEW_DURATION_LIMIT: 600, // 10 minutes in seconds

  // Learning Goals and Requirements
  MIN_LEARNING_GOALS: 2,
  MAX_LEARNING_GOALS: 15,
  MIN_LEARNING_GOAL_LENGTH: 10,
  MAX_LEARNING_GOAL_LENGTH: 200,
  MIN_REQUIREMENTS: 1,
  MAX_REQUIREMENTS: 10,
  MIN_REQUIREMENT_LENGTH: 5,
  MAX_REQUIREMENT_LENGTH: 200,

  // Text Length Requirements
  MIN_TITLE_LENGTH: 1,
  MAX_TITLE_LENGTH: 100,
  MIN_SUBTITLE_LENGTH: 0,
  MAX_SUBTITLE_LENGTH: 200,
  MIN_DESCRIPTION_LENGTH: 3,
  MAX_DESCRIPTION_LENGTH: 5000,

  // Instructor Requirements
  MIN_INSTRUCTORS: 1,
  MAX_INSTRUCTORS: 5,
  MIN_INSTRUCTOR_BIO_LENGTH: 10,
  MAX_INSTRUCTOR_BIO_LENGTH: 500,
  MIN_INSTRUCTOR_TITLE_LENGTH: 3,
  MAX_INSTRUCTOR_TITLE_LENGTH: 100,

  // Price Limits
  MAX_PRICE: 9999999.99,
  DECIMAL_PLACES: 2,

  // Language
  MIN_LANGUAGE_LENGTH: 2,
  MAX_LANGUAGE_LENGTH: 35,
  LANGUAGE_PATTERN: /^[a-z]{2}(-[A-Z]{2})?$/,
  DEFAULT_LANGUAGE: 'en',

  // Asset ID Pattern
  ASSET_ID_PATTERN: /^c[a-z0-9]{24}$/,
} as const;
