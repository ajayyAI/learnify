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

export type ResourceType = 'INTERNAL' | 'EXTERNAL';

export interface Resource {
  id: string;
  lessonId: string;
  resourceTitle: string;
  resourceType: ResourceType;
  // For EXTERNAL type
  externalUrl?: string;
  // For INTERNAL type
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  altText?: string;
  metadata?: Record<string, unknown>;
  // Other properties that might come from the API
  type?: string;
  assetId?: string | null;
  url?: string;
  title?: string;
  uploadUrl?: string;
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

export interface LessonItemProps {
  chapter: Chapter;
  lesson: Lesson;
  lessonIndex: number;
  onToggle: (chapterId: string, lessonId: string) => void;
  onUpdate: (
    chapterId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => void;
  onDelete: (chapterId: string, lessonId: string) => void;
  onSelectContent: (
    chapterId: string,
    lessonId: string,
    contentType?: ContentType
  ) => void;
  onLessonDescription: (chapterId: string, lessonId: string) => void;
  onLessonResources: (chapterId: string, lessonId: string) => void;
  onLessonDescriptionSave: (
    chapterId: string,
    lessonId: string,
    description: string
  ) => void;
  onLessonResourcesSave: (
    chapterId: string,
    lessonId: string,
    resources: Lesson['resources']
  ) => void;
  onToggleExpand: (chapterId: string, lessonId: string) => void;
}

export interface ResourceEditorProps {
  resources: Resource[];
  onSave: (resources: Resource[]) => void;
  onCancel: () => void;
  lessonId: string;
}
