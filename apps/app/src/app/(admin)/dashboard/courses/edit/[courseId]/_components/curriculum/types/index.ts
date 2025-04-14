import type {
  BaseCourseChapter,
  BaseCourseLesson,
  ContentType,
} from '@/types/course';
import type {
  ExternalResource as SharedExternalResource,
  InternalResource as SharedInternalResource,
  Resource as SharedResource,
} from '@learnify/types';

export type LessonState =
  | 'view'
  | 'edit'
  | 'content-select'
  | 'description'
  | 'resources'
  | 'document-edit'
  | 'content-edit';

export type Resource = SharedResource & {
  lessonId?: string;
  resourceTitle?: string;
};

export const isExternalResource = (
  resource: Resource
): resource is SharedExternalResource & {
  lessonId?: string;
  resourceTitle?: string;
} => {
  return resource.resourceType === 'EXTERNAL';
};

export const isInternalResource = (
  resource: Resource
): resource is SharedInternalResource & {
  lessonId?: string;
  resourceTitle?: string;
} => {
  return resource.resourceType === 'INTERNAL';
};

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

export type DocumentResourceType = 'link' | 'attachment';

export interface DocumentResource {
  type: DocumentResourceType;
  title: string;
  url?: string;
  assetId?: string;
}

export type ContentFormat = 'markdown' | 'html' | 'richtext';

export interface DocumentContentData {
  format: ContentFormat;
  body: string;
  readingTimeMinutes?: number;
  author?: string;
  lastUpdated?: string;
  resources?: DocumentResource[];
  showTableOfContents?: boolean;
}

export interface DocumentContent {
  contentType: ContentType.DOCUMENT;
  data: DocumentContentData;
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
