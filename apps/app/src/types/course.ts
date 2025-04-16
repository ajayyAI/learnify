import type { VideoPlaybackData } from '@/services/video-asset-service';
import type { AssetStatus, Course, PublishStatus } from '@learnify/types';

export enum ContentType {
  DOCUMENT = 'DOCUMENT',
  VIDEO = 'VIDEO',
}

export interface DocumentContent {
  format?: string;
  body?: string;
  readingTimeMinutes?: number;
  lastUpdated?: string;
  [key: string]: unknown;
}

export type VideoContent = VideoPlaybackData & AssetContent;

export type AssetContent = {
  duration: number;
  status: AssetStatus;
  createdAt: string;
  fileName: string;
  [key: string]: unknown;
};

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
  content?: DocumentContent;
  displayOrder: number;
  durationSeconds?: number;
  isFreePreview: boolean;
  mediaAssetId?: string;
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
