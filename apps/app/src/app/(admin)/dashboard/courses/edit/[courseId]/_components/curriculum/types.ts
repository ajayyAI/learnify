export enum ContentType {
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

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

export interface Lesson {
  id: string;
  title: string;
  description: string;
  contentType: ContentType;
  displayOrder: number;
  isFreePreview?: boolean;
  durationSeconds?: number;
  content?: Record<string, unknown>;
  // UI state properties
  state: LessonState;
  isExpanded: boolean;
  resources: Resource[];
}

export interface Chapter {
  id: string;
  title: string;
  description: string;
  displayOrder: number;
  lessons: Lesson[];
  // UI state properties
  isEditing: boolean;
}
