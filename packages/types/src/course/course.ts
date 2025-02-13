import type { Content, ContentState, ContentType } from './content';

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

export interface UpdateInstructor {
  instructorId: string;
  featured?: boolean;
  order?: number;
}

export interface SelectedInstructor {
  instructorId: string;
  name: string;
  image: string | null;
  headline: string;
  bio: string;
  website?: string | null;
  social?: Record<string, string | undefined>;
}

// Course Instructor
export interface CourseInstructor {
  courseId: string;
  instructorId: string;
  featured: boolean;
  order: number;
  instructor?: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    bio: string | null;
    headline: string | null;
    website?: string | null;
    social: {
      twitter?: string | null;
      linkedin?: string | null;
      github?: string | null;
      youtube?: string | null;
    };
  };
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
  createdAt?: Date;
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

// API update type for section
export type SectionUpdate = {
  title?: string;
  description?: string | null;
};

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
  MAX_SECTIONS: 50,
  MAX_CONTENTS_PER_SECTION: 100,

  PREVIEW_CONTENT_LIMIT: 10,
  PREVIEW_DURATION_LIMIT: 1800,

  MAX_LEARNING_GOALS: 30,
  MAX_LEARNING_GOAL_LENGTH: 500,
  MAX_REQUIREMENTS: 20,
  MAX_REQUIREMENT_LENGTH: 500,

  MIN_TITLE_LENGTH: 1,
  MAX_TITLE_LENGTH: 200,
  MAX_SUBTITLE_LENGTH: 500,
  MAX_DESCRIPTION_LENGTH: 10000,

  MAX_INSTRUCTORS: 10,
  MAX_INSTRUCTOR_BIO_LENGTH: 1000,
  MAX_INSTRUCTOR_TITLE_LENGTH: 200,

  MAX_PRICE: 9999999.99,
  DECIMAL_PLACES: 2,

  ASSET_ID_PATTERN: /^c[a-z0-9]{24}$/,
} as const;

// new types for course response
export interface TCourse {
  id: string;
  categoryId: number;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  status: ContentState;
  price: number;
  discountPrice?: number;
  language: string;
  level: CourseLevel;
  learningGoals: string[];
  requirements: string[];

  thumbnail?: {
    id: string;
    bucket: string;
    key: string;
    filename: string;
    mimeType: string;
    url?: string;
  };

  previewVideo?: {
    id: string;
    bucket: string;
    key: string;
    filename: string;
    mimeType: string;
    url?: string;
  };

  enrollmentCount: number;
  rating: number;

  instructors: Array<{
    id: string;
    name: string;
    featured: boolean;
    order: number;
  }>;

  sections: Array<{
    id: string;
    title: string;
    description?: string;
    position: number;
    isPublished: boolean;
    contents: Array<{
      id: string;
      type: ContentType;
      title: string;
      description?: string;
      position: number;
      isPublished: boolean;
      isPreview: boolean;
      isFree: boolean;
      duration?: number;
      videoId?: string;
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
      content?: any;
      createdAt: Date;
      updatedAt: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
  }>;

  totalLectures: number;
  totalDuration: number;

  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
  deletedAt?: Date;
}
