import type { Course, PublishStatus } from '@learnify/types';

export enum ContentType {
  DOCUMENT = 'DOCUMENT',
  VIDEO = 'VIDEO',
}

export interface BaseCourseChapter {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  displayOrder: number;
  lessons?: BaseCourseLesson[];
}

export interface BaseCourseLesson {
  id: string;
  chapterId: string;
  title: string;
  description?: string;
  contentType: ContentType;
  content?: Record<string, unknown>;
  displayOrder: number;
  durationSeconds?: number;
  isFreePreview: boolean;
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
