import type { CourseResponse } from '@/types';
import type { CourseFormData } from '../schema';
import type { UseAssetManagerResult } from './asset-manager';

export interface SaveResult {
  success: boolean;
  error?: string;
  savedSections?: string[];
}

export type CourseSection =
  | 'courseInfo'
  | 'pricing'
  | 'curriculum'
  | 'instructor';

export interface ChangedLessonContent {
  lessonId: string;
  body: string;
  format: 'html';
}

export interface SaveMutationResult {
  savedSections: string[];
  course: CourseResponse | null;
}

export interface CourseFormHookReturn {
  isSaving: boolean;
  isDirty: boolean;
  save: () => Promise<SaveResult>;
  autoSave: () => Promise<boolean>;
  initializeBaseline: (courseData: CourseFormData) => void;
  setupChangeDetection: () => () => void;
  checkIsDirty: () => boolean;
  assetManager: UseAssetManagerResult;
}
