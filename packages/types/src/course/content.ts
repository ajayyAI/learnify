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

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// The generic base content type.
// biome-ignore lint/complexity/noBannedTypes: <explanation>
export interface BaseContent<T = {}> {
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
  content: T;
}

export interface VideoContentFields {
  videoId: string;
  duration: number;
}

export interface DocumentContentFields {
  text: string;
  attachments?: string[];
}

// Quiz content
export interface QuizQuestion {
  question: string;
  options: string[];
  correctOption: number;
  explanation?: string;
}

// Assignment content
export interface RubricCriterion {
  criterion: string;
  points: number;
  description?: string;
}

export interface QuizContentFields {
  questions: QuizQuestion[];
  passingScore: number;
  timeLimit?: number;
}

export interface AssignmentContentFields {
  instructions: string;
  rubric?: RubricCriterion[];
  deadline?: string;
  dueDate?: string;
  maxAttempts: number;
  attachments?: string[];
  submissionType: 'file' | 'text' | 'link' | 'github';
}

export interface VideoContent extends BaseContent<VideoContentFields> {
  type: ContentType.VIDEO;
}

export interface DocumentContent extends BaseContent<DocumentContentFields> {
  type: ContentType.DOCUMENT;
}

export interface QuizContent extends BaseContent<QuizContentFields> {
  type: ContentType.QUIZ;
}

export interface AssignmentContent
  extends BaseContent<AssignmentContentFields> {
  type: ContentType.ASSIGNMENT;
}

export type Content =
  | VideoContent
  | DocumentContent
  | QuizContent
  | AssignmentContent;

export interface CreateContentData {
  title: string;
  type: ContentType;
}

export type UpdateContentData =
  | DeepPartial<VideoContent>
  | DeepPartial<DocumentContent>
  | DeepPartial<QuizContent>
  | DeepPartial<AssignmentContent>;
