export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
  QUIZ = 'QUIZ',
  ASSIGNMENT = 'ASSIGNMENT',
}

export enum ContentState {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

// Base content interface
export interface BaseContent {
  id: string;
  sectionId: string;
  title: string;
  description?: string | null;
  type: ContentType;
  position: number;
  state: ContentState;
  isPreview: boolean;
  isFree: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Video content
export interface VideoContent extends BaseContent {
  type: ContentType.VIDEO;
  videoId: string;
  duration: number;
}

// Document content
export interface DocumentContent extends BaseContent {
  type: ContentType.DOCUMENT;
  content: string;
  attachments?: string[];
}

// Quiz content
export interface QuizQuestion {
  question: string;
  options: string[];
  correctOption: number;
  explanation?: string;
}

export interface QuizContent extends BaseContent {
  type: ContentType.QUIZ;
  questions: QuizQuestion[];
  passingScore: number;
  timeLimit?: number;
}

// Assignment content
export interface RubricCriterion {
  criterion: string;
  points: number;
  description?: string;
}

export interface AssignmentContent extends BaseContent {
  type: ContentType.ASSIGNMENT;
  instructions: string;
  rubric?: RubricCriterion[];
  deadline?: string;
  dueDate?: string;
  maxAttempts: number;
  attachments?: string[];
  submissionType: 'file' | 'text' | 'link' | 'github';
}

// Union type for all content types
export type Content =
  | VideoContent
  | DocumentContent
  | QuizContent
  | AssignmentContent;

// Helper type guard functions
export const isVideoContent = (content: Content): content is VideoContent =>
  content.type === ContentType.VIDEO;

export const isDocumentContent = (
  content: Content
): content is DocumentContent => content.type === ContentType.DOCUMENT;

export const isQuizContent = (content: Content): content is QuizContent =>
  content.type === ContentType.QUIZ;

export const isAssignmentContent = (
  content: Content
): content is AssignmentContent => content.type === ContentType.ASSIGNMENT;

// Create content data type
export interface CreateContentData {
  title: string;
  description?: string | null;
  type: ContentType;
  isPreview?: boolean;
  isFree?: boolean;

  // Video specific
  videoId?: string;
  duration?: number;

  // Document specific
  content?: string;
  attachments?: string[];

  // Quiz specific
  questions?: QuizQuestion[];
  passingScore?: number;
  timeLimit?: number;

  // Assignment specific
  instructions?: string;
  rubric?: RubricCriterion[];
  dueDate?: string;
  maxAttempts?: number;
}

// Update content data type
export interface UpdateContentData
  extends Partial<Omit<CreateContentData, 'type'>> {
  type: ContentType;
}

// API update type for content
export type ContentUpdate = {
  title?: string;
  description?: string | null;
  isPreview?: boolean;
  isFree?: boolean;
  state?: ContentState;
  position?: number;

  // Video specific
  videoId?: string;
  duration?: number;

  // Document specific
  content?: string;
  attachments?: string[];

  // Quiz specific
  questions?: QuizQuestion[];
  passingScore?: number;
  timeLimit?: number;

  // Assignment specific
  instructions?: string;
  rubric?: RubricCriterion[];
  deadline?: string;
  dueDate?: string;
  maxAttempts?: number;
  submissionType?: 'file' | 'text' | 'link' | 'github';
};
