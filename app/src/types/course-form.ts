import type { CourseFormData } from '@/hooks/course-form/schema';
import type {
  AssetStatus,
  ContentType,
  CourseLevel,
  InstructorRole,
  InstructorStatus,
  PublishStatus,
} from './course';
import type { ResourceType } from './resource';

// Section-specific data types (simplified)
export type CourseInfoData = CourseFormData['courseInfo'];
export type PricingData = CourseFormData['pricing'];
export type CurriculumData = CourseFormData['curriculum'];
export type InstructorData = CourseFormData['instructor'];
export type PublishData = CourseFormData['publish'];

// ===================== ASSET TYPES =====================

export interface AssetReference {
  id: string;
  url?: string;
  fileName?: string;
  mimeType?: string;
}

export interface VideoAssetReference extends AssetReference {
  muxPlaybackId?: string;
  duration?: number;
  thumbnailUrl?: string;
  status?: AssetStatus;
}

// ===================== LESSON TYPES =====================

export interface VideoLessonContent {
  contentType: 'VIDEO';
  mediaAssetId?: string;
  muxAssetId?: string;
  muxPlaybackId?: string;
  duration?: number;
  thumbnailAssetId?: string;
  processingStatus?: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  videoPlaybackData?: {
    playbackId: string;
    streamingUrl: string;
    hlsUrl: string;
    mp4Url: string;
    thumbnailUrl: string;
    tokens: {
      playback: { token: string };
      thumbnail: { token: string };
    };
  };
}

export interface DocumentLessonContent {
  contentType: 'DOCUMENT';
  body?: string;
  wordCount?: number;
  estimatedReadTime?: number;
  format?: string;
}

export type LessonContent = VideoLessonContent | DocumentLessonContent;

export interface LessonResourceResponse {
  id: string;
  resourceType: ResourceType;
  title: string;
  assetId?: string;
  externalUrl?: string;
  asset?: AssetReference;
}

export interface LessonResponse {
  id: string;
  title: string;
  description?: string;
  contentType: ContentType;
  displayOrder: number;
  isFreePreview: boolean;
  status: PublishStatus;
  content?: LessonContent;
  durationFormatted?: string;
  mediaAsset?: VideoAssetReference;
  videoPlaybackData?: {
    playbackId: string;
    streamingUrl: string;
    hlsUrl: string;
    mp4Url: string;
    thumbnailUrl: string;
    tokens: {
      playback: { token: string };
      thumbnail: { token: string };
    };
  };
  resources: LessonResourceResponse[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  _count?: {
    progress: number;
  };
}

// ===================== CHAPTER TYPES =====================

export interface ChapterResponse {
  id: string;
  title: string;
  description?: string;
  displayOrder: number;
  lessonCount: number;
  totalDuration: number;
  totalDurationFormatted: string;
  lessons: LessonResponse[];
  createdAt: string;
  updatedAt: string;
}

// ===================== INSTRUCTOR TYPES =====================

export interface InstructorDetails {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
  website?: string;
  socialLinks?: Record<string, string>;
}

export interface CourseInstructorResponse {
  instructorId: string;
  role: InstructorRole;
  status: InstructorStatus;
  isFeatured: boolean;
  canEdit: boolean;
  canManageQA: boolean;
  displayOrder: number;
  acceptedAt?: string;
  instructor: InstructorDetails;
}

// ===================== CATEGORY & CREATOR TYPES =====================

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface CreatorResponse {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
}

// ===================== STATISTICS TYPES =====================

export interface CourseStatistics {
  lessonCount: number;
  chapterCount: number;
  durationSeconds: number;
  durationFormatted: string;
  enrollmentCount: number;
  averageRating: number;
  reviewCount: number;
}

// ===================== MAIN COURSE RESPONSE =====================

export interface CourseResponse {
  // Basic info
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  level: CourseLevel;
  language: string;
  status: PublishStatus;

  // Pricing
  price: number;
  salePrice?: number;
  salePriceEndDate?: string;

  // Computed pricing fields
  isFree: boolean;
  effectivePrice: number;
  formattedPrice: string;
  hasSalePrice: boolean;

  // Learning content
  learningObjectives: string[];
  prerequisites: string[];

  // Assets
  thumbnail?: AssetReference;
  promoVideo?: VideoAssetReference;

  // Relations
  category: CategoryResponse;
  creator: CreatorResponse;
  instructors: CourseInstructorResponse[];
  chapters: ChapterResponse[];

  // Statistics
  statistics: CourseStatistics;

  // Metadata
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  lastContentUpdateAt?: string;
}
