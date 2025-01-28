// Core Enums
export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
  QUIZ = 'QUIZ',
}

export enum ContentState {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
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
  description?: string | null;
  parentId?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

// Course Instructor
export interface CourseInstructor {
  id: string;
  userId: string;
  courseId: string;
  bio?: string | null;
  title?: string | null;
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
  order: number;
  contents?: Content[];
  createdAt: Date;
  updatedAt: Date;
}

// Content Interface
export interface Content {
  id: string;
  sectionId: string;
  title: string;
  description?: string | null;
  type: ContentType;
  duration?: number | null;
  order: number;
  videoId?: string | null;
  documentId?: string | null;
  quizId?: string | null;
  state: ContentState;
  createdAt: Date;
  updatedAt: Date;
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

// Client-side types for course operations
export interface CreateCourseData {
  title: string;
  categoryId: number;
}

export interface UpdateCourseData extends Partial<CreateCourseData> {
  subtitle?: string | null;
  description?: string | null;
  price?: number;
  discountPrice?: number | null;
  level?: CourseLevel;
  learningGoals?: string[];
  requirements?: string[];
  thumbnailId?: string | null;
  previewVideoId?: string | null;
  instructors?: {
    instructorId: string;
    bio?: string | null;
    title?: string | null;
    featured?: boolean;
  }[];
}

export interface CreateSectionData {
  courseId: string;
  title: string;
  description?: string | null;
  order: number;
}

export interface UpdateSectionData extends Partial<CreateSectionData> {}

export interface CreateContentData {
  sectionId: string;
  title: string;
  description?: string | null;
  type: ContentType;
  duration?: number | null;
  order: number;
  videoId?: string | null;
  documentId?: string | null;
  quizId?: string | null;
  state: ContentState;
}

export interface UpdateContentData extends Partial<CreateContentData> {}
