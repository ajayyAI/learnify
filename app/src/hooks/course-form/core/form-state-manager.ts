import { useCallback, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CourseFormData } from '../schema';
import type { ChangeDetector } from './change-detection';
import type { ChangedLessonContent } from './types';

/**
 * Form state manager for course form
 */
export function useFormStateManager(
  form: UseFormReturn<CourseFormData>,
  changeDetector: ChangeDetector
) {
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Check if form has unsaved changes
  const checkIsDirty = useCallback(() => {
    const currentData = form.getValues();
    const hasChanges = changeDetector.checkIsDirty(currentData);
    setIsDirty(hasChanges);
    return hasChanges;
  }, [form, changeDetector]);

  // Get changed sections
  const getChangedSections = useCallback(() => {
    const currentData = form.getValues();
    return changeDetector.getChangedSections(currentData);
  }, [form, changeDetector]);

  // Get changed lesson content
  const getChangedLessonContent = useCallback(() => {
    const currentData = form.getValues();
    return changeDetector.getChangedLessonContent(currentData);
  }, [form, changeDetector]);

  // Initialize baseline
  const initializeBaseline = useCallback(
    (courseData: CourseFormData) => {
      changeDetector.setBaselines(courseData);
      setIsDirty(false);
    },
    [changeDetector]
  );

  // Set up change detection
  const setupChangeDetection = useCallback(() => {
    const subscription = form.watch(() => {
      setTimeout(() => checkIsDirty(), 100);
    });
    return subscription.unsubscribe;
  }, [form, checkIsDirty]);

  // Update content baselines after save
  const updateContentBaselines = useCallback(
    (changedContent: ChangedLessonContent[]) => {
      changeDetector.updateContentBaselines(changedContent);
    },
    [changeDetector]
  );

  return {
    isSaving,
    setIsSaving,
    isDirty,
    checkIsDirty,
    getChangedSections,
    getChangedLessonContent,
    initializeBaseline,
    setupChangeDetection,
    updateContentBaselines,
  };
}
