export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  ALL_LEVELS = 'ALL_LEVELS',
}

export enum ContentState {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

export enum AssetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export enum InstructorStatus {
  INVITED = 'INVITED',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  REMOVED = 'REMOVED',
}

// new types for course response
export interface TInstructor {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
  social?: { [key: string]: string | undefined };
  website?: string;
}

export interface TCourse {
  id: string;
  categoryId: number;
  // Marking slug optional since it’s missing in the output
  category: {
    id: number;
    name: string;
    slug?: string;
  };
  slug: string;
  title: string;
  subtitle: string;
  description?: string;
  status: ContentState;
  price: number | string;
  discountPrice?: number | string;
  language: string;
  level: CourseLevel;
  learningGoals: string[];
  requirements: string[];

  thumbnail?: {
    id: string;
    url: string;
  };
  previewVideo?: {
    id: string;
    url?: string;
  };

  enrollmentCount: number;
  rating: number;
  reviews?: number;

  instructors: Array<{
    courseId: string;
    instructorId: string;
    featured: boolean;
    order: number;
    instructor: TInstructor;
  }>;

  sections: Array<{
    id: string;
    courseId: string;
    title: string;
    description?: string;
    position: string;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
    contents: Array<{
      id: string;
      title: string;
      description?: string;
      type: ContentType;
      content?: { [key: string]: string | undefined };
      createdAt: Date;
      updatedAt: Date;
      isPreview: boolean;
      sectionId: string;
      position: string;
      isPublished: boolean;
      isFree: boolean;
      duration?: number | null;
      videoId?: string | null;
      isCompleted?: boolean;
      resources?: Array<{ title: string; url: string }>;
    }>;
  }>;

  totalLectures: number;
  totalDuration: number;

  progress?: number;

  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date | null;
  deletedAt?: Date | null;
}

/**
 * Course entity type definition based on Prisma schema
 */
export type Course = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  status: PublishStatus;
  categoryId: string;
  category: {
    id: string;
    name: string;
  };
  level: CourseLevel;
  language: string;
  price: number;
  salePrice?: string | null;
  salePriceEndDate?: string | null;
  learningObjectives?: string[];
  prerequisites?: string[];
  durationSeconds: number;
  lessonCount: number;
  enrollmentCount: number;
  averageRating: number;
  reviewCount: number;
  instructors: Array<{
    courseId: string;
    instructorId: string;
    status: InstructorStatus;
    acceptedAt?: string | null;
    isFeatured: boolean;
    displayOrder: number;
    instructor: Instructor;
  }>;
  thumbnailId?: string | null;
  thumbnailUrl: string;
  promoVideoId?: string | null;
  promoVideo?: AssetSummary;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  lastContentUpdateAt?: string | null;
};

/**
 * Category entity type definition based on Prisma schema
 */
export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  courseCount: number;
  createdAt: string;
  updatedAt: string;
};

export enum PublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

// =========================
export type Asset = {
  id: string;
  fileName: string;
  mimeType: string;
  duration: number;
  status: AssetStatus;
  type: string;
  createdAt: string;
  objectKey: string;
  fileSizeBytes: number;
  muxPlaybackId: string | null;
  isDownloadable: boolean;
  altText: string | null;
};

export type AssetSummary = Pick<
  Asset,
  | 'id'
  | 'fileName'
  | 'mimeType'
  | 'duration'
  | 'status'
  | 'type'
  | 'createdAt'
  | 'muxPlaybackId'
>;

// =========================
export type Instructor = {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
  socialLinks?: { [key: string]: string | undefined };
  website?: string;
};

export type Creator = {
  id: string;
  name: string;
  email: string;
  image?: string;
  headline?: string;
  bio?: string;
};
