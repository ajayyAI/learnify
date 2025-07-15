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

// Course section types
export type CourseSection =
  | 'courseInfo'
  | 'pricing'
  | 'curriculum'
  | 'instructor'
  | 'publish';

// Save strategy types
export interface SaveResult {
  success: boolean;
  version?: number;
  error?: string;
  errorDetails?: {
    message: string;
    code: string;
    details: string[];
  } | null;
  conflicts?: ConflictDetails[];
}

export interface ConflictDetails {
  section: CourseSection;
  field: string;
  currentValue: unknown;
  serverValue: unknown;
}

export interface SaveMetrics {
  lastSaved: Date | null;
  saveCount: number;
  errorCount: number;
  conflictCount: number;
  totalChanges: number;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

// Section-specific data types
export type CourseInfoData = CourseFormData['courseInfo'];
export type PricingData = CourseFormData['pricing'];
export type CurriculumData = CourseFormData['curriculum'];
export type InstructorData = CourseFormData['instructor'];
export type PublishData = CourseFormData['publish'];

// Union type for section data
export type SectionData =
  | { section: 'courseInfo'; data: CourseInfoData }
  | { section: 'pricing'; data: PricingData }
  | { section: 'curriculum'; data: CurriculumData }
  | { section: 'instructor'; data: InstructorData }
  | { section: 'publish'; data: PublishData };

// Change tracking types
export interface SectionChange {
  section: CourseSection;
  hasChanged: boolean;
  lastChanged: Date | null;
}

export interface FormChangeTrackerOptions {
  onSectionChange: (
    section: CourseSection,
    data: SectionData['data'],
    callType?: 'immediate' | 'debounced'
  ) => void;
  debounceMs?: number;
  enableAutoSave?: boolean;
}

// Error recovery types
export type ErrorType =
  | 'network'
  | 'validation'
  | 'conflict'
  | 'permission'
  | 'unknown';

export interface ErrorDetails {
  type: ErrorType;
  message: string;
  section?: CourseSection;
  field?: string;
  retryable: boolean;
  retryCount: number;
}

export interface ErrorRecoveryOptions {
  maxRetries?: number;
  retryDelay?: number;
  showToast?: boolean;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface SectionValidationResult extends ValidationResult {
  section: CourseSection;
}

export interface ValidationRequirement {
  required: boolean;
  customValidation?: (data: CourseFormData) => string | null;
}

// API transformation types
export interface ServerCourseInfo {
  title?: string;
  subtitle?: string;
  description?: string;
  categoryId?: string;
  level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
  learningObjectives?: string[];
  prerequisites?: string[];
  language?: string;
  thumbnailId?: string;
  promoVideoId?: string;
}

export interface ServerPricing {
  price?: string;
  salePrice?: string;
  salePriceEndDate?: Date;
}

// API response types
export interface CourseAdminResponse {
  id: string;
  version: number;
  updatedAt: string;
  [key: string]: unknown;
}

// Form state types
export interface CourseFormState {
  isLoading: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  currentSection: CourseSection;
  errors: Record<string, ErrorDetails>;
  metrics: SaveMetrics;
}

// Navigation types
export interface WizardStep {
  id: number;
  key: CourseSection;
  label: string;
  description: string;
  path: string;
  icon: string;
}

// Context types
export interface CourseFormContextValue extends CourseFormState {
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  form: any; // Will be typed properly when integrating with react-hook-form
  courseId: string;
  steps: WizardStep[];
  isFormLoaded: boolean;
  error: string | null;
  setIsLoading: (loading: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  setError: (error: string | null) => void;
  validateCurrentStep: () => Promise<boolean>;
  navigateToStep: (stepKey: string) => void;
}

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
