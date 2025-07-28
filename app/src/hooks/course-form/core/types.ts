import type { CourseResponse } from '@/types';

// Core types for the course form system
export type StepKey =
  | 'course-info'
  | 'pricing-access'
  | 'curriculum-structure'
  | 'content-upload'
  | 'instructor-details'
  | 'final-review';

export interface StepSaveResult {
  success: boolean;
  error?: string;
  courseData?: CourseResponse;
  needsDocumentSave?: boolean;
}

export interface StepConfig {
  key: StepKey;
  displayName: string;
  hasAssets?: boolean;
}

export const STEP_CONFIGS: Record<StepKey, StepConfig> = {
  'course-info': {
    key: 'course-info',
    displayName: 'Course Information',
    hasAssets: true,
  },
  'pricing-access': {
    key: 'pricing-access',
    displayName: 'Pricing',
  },
  'curriculum-structure': {
    key: 'curriculum-structure',
    displayName: 'Curriculum',
  },
  'content-upload': {
    key: 'content-upload',
    displayName: 'Content',
  },
  'instructor-details': {
    key: 'instructor-details',
    displayName: 'Instructors',
  },
  'final-review': {
    key: 'final-review',
    displayName: 'Course',
  },
};
