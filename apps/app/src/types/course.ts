import type { Course, PublishStatus } from '@learnify/types';

export interface CourseChapter {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export enum ContentType {
  DOCUMENT = 'DOCUMENT',
  VIDEO = 'VIDEO',
  QUIZ = 'QUIZ',
  ASSIGNMENT = 'ASSIGNMENT',
}

export interface CourseLesson {
  id: string;
  chapterId: string;
  title: string;
  description?: string;
  contentType: ContentType;
  content?: Record<string, unknown>;
  displayOrder: number;
  durationSeconds?: number;
  isFreePreview: boolean;
  createdAt: string;
  updatedAt: string;
}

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

export interface CourseChapterFormValues {
  title: string;
  description?: string;
  displayOrder?: number;
}

export interface CourseLessonFormValues {
  title: string;
  contentType: ContentType;
  description?: string;
  content?: Record<string, unknown>;
  durationSeconds?: number;
  displayOrder?: number;
  isFreePreview: boolean;
}

export type CourseQueryParams = {
  includeRelations?: boolean;
  searchTerm?: string;
  status?: PublishStatus;
  level?: Course['level'];
  creatorId?: string;
  categoryId?: string;
  orderByDirection?: 'asc' | 'desc';
  orderByField?: string;
  take?: number;
  skip?: number;
};
