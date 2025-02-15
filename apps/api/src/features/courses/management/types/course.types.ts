import {
  Asset,
  Content,
  ContentType,
  Course,
  CourseCategory,
  CourseInstructor,
  Prisma,
  Section,
} from "@prisma/client";
import type { JsonValue } from "@prisma/client/runtime/library";

// Base Types
export type CourseWithInstructors = Course & {
  _count: {
    enrollments: number;
    reviews: number;
  };
  category: Partial<CourseCategory>;
  instructors: (CourseInstructor & {
    instructor: {
      id: string;
      name: string;
      email: string;
      image: string;
    };
  })[];
  sections: (Section & {
    contents: {
      type: ContentType;
      content: JsonValue;
      id: string;
      title: string;
      createdAt: Date;
      updatedAt: Date;
      description: string;
      isPreview: boolean;
      sectionId: string;
      position: bigint;
      isPublished: boolean;
      isFree: boolean;
      duration: number;
    }[];
  })[];
  thumbnail?: Asset;
  previewVideo?: Asset;
};

export type CourseWithSections = Course & {
  sections?: (Section & {
    contents?: Content[];
  })[];
  thumbnail?: Asset;
  previewVideo?: Asset;
};

// Instructor Types
export interface InstructorUpdate {
  instructorId?: string;
  bio: string | null;
  title: string | null;
  featured: boolean;
}

export interface ExistingInstructor extends InstructorUpdate {
  id: string;
}

// Validation Types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    totalDuration: number;
    totalLectures: number;
  };
}

// Service Types
export interface CourseQueryParams {
  skip?: number;
  take?: number;
  status?: Course["status"];
  categoryId?: number;
}

export interface CourseQueryResult {
  items: CourseWithInstructors[];
  meta: {
    total: number;
    skip?: number;
    take?: number;
  };
}

// Include Types
export const CourseIncludes = {
  _count: {
    select: {
      enrollments: true,
      reviews: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
    },
  },
  instructors: {
    include: {
      instructor: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          bio: true,
          headline: true,
          social: true,
          website: true,
        },
      },
    },
  },
  sections: {
    orderBy: { position: "asc" as const },
    include: {
      contents: {
        orderBy: { position: "asc" as const },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          isPreview: true,
          sectionId: true,
          position: true,
          isPublished: true,
          isFree: true,
          duration: true,
        },
      },
    },
  },
  thumbnail: true,
  previewVideo: true,
} as const;

export type CourseIncludesType = typeof CourseIncludes;

// Validation Rules
export const COURSE_VALIDATION_RULES = {
  // Section and Content Requirements
  MIN_SECTIONS: 1,
  MAX_SECTIONS: 50,
  MIN_CONTENTS_PER_SECTION: 1,
  MAX_CONTENTS_PER_SECTION: 100,
  MIN_TOTAL_CONTENTS: 1,

  // Preview Content Limits
  PREVIEW_CONTENT_LIMIT: 10,
  PREVIEW_DURATION_LIMIT: 1800, // 30 minutes

  // Learning Goals and Requirements
  MIN_LEARNING_GOALS: 2,
  MAX_LEARNING_GOALS: 30,
  MAX_LEARNING_GOAL_LENGTH: 500,
  MIN_REQUIREMENTS: 1,
  MAX_REQUIREMENTS: 20,
  MAX_REQUIREMENT_LENGTH: 500,

  // Text Length Requirements
  MIN_TITLE_LENGTH: 3,
  MAX_TITLE_LENGTH: 150,
  MIN_SUBTITLE_LENGTH: 0,
  MAX_SUBTITLE_LENGTH: 500,
  MIN_DESCRIPTION_LENGTH: 50,
  MAX_DESCRIPTION_LENGTH: 5000,

  // Instructor Requirements
  MIN_INSTRUCTORS: 1,
  MAX_INSTRUCTORS: 5,
  MIN_INSTRUCTOR_BIO_LENGTH: 1,
  MAX_INSTRUCTOR_BIO_LENGTH: 1000,
  MIN_INSTRUCTOR_TITLE_LENGTH: 1,
  MAX_INSTRUCTOR_TITLE_LENGTH: 200,

  // Price Limits
  MIN_PRICE: 0,
  MAX_PRICE: 9999999.99,
  DECIMAL_PLACES: 2,

  // Language
  MIN_LANGUAGE_LENGTH: 2,
  MAX_LANGUAGE_LENGTH: 35,
  LANGUAGE_PATTERN: /^[a-z]{2}(-[A-Z]{2})?$/,
  DEFAULT_LANGUAGE: "en",

  // Asset ID Pattern
  ASSET_ID_PATTERN: /^c[a-z0-9]{24}$/,

  // Other Constraints
  MIN_TOTAL_DURATION: 30 * 60,
} as const;

// Utility Types
export type CourseUpdateData = Partial<Prisma.CourseUpdateInput>;
export type CourseCreateData = Prisma.CourseCreateInput;

export interface InstructorChanges {
  create: InstructorUpdate[];
  update: {
    where: { id: string };
    data: Omit<InstructorUpdate, "instructorId">;
  }[];
  delete: string[];
}
