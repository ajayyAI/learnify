import type {
  BaseCourseChapter,
  BaseCourseLesson,
  ContentType,
} from '@/types/course';

// Define UI state types
export type LessonState =
  | 'view'
  | 'edit'
  | 'content-select'
  | 'description'
  | 'resources';

export type ResourceType = 'url' | 'file';

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  url?: string;
  fileUrl?: string;
  fileName?: string;
}

export interface LessonUIState {
  state: LessonState;
  isExpanded: boolean;
  resources: Resource[];
}

export interface ChapterUIState {
  isEditing: boolean;
}

// Extended types
export type Lesson = BaseCourseLesson & LessonUIState;

export type Chapter = Omit<BaseCourseChapter, 'lessons'> & {
  lessons: Lesson[];
  isEditing: boolean;
};

export interface DocumentContent {
  contentType: ContentType.DOCUMENT;
  data: {
    format: 'markdown' | 'html' | 'richtext';
    body: string;
    readingTimeMinutes?: number;
    author?: string;
    lastUpdated?: string;
    resources?: Array<{
      type: 'link' | 'attachment';
      title: string;
      url?: string;
      assetId?: string;
    }>;
    showTableOfContents?: boolean;
  };
}
