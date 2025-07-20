import { toast } from '@/components/ui/sonner';
import type { CourseResponse } from '@/types';
import { useCallback, useMemo } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CourseFormData } from '../schema';
import { ChangeDetector } from './change-detection';
import { mergeCurriculumData } from './data-transformer';
import { useFormStateManager } from './form-state-manager';
import { useSaveMutation } from './save-mutation';
import type { CourseFormHookReturn, SaveResult } from './types';

/**
 * Course form hook with modular architecture
 * - Immediate resource uploads (no pending state)
 * - Clean change detection
 * - Focused on core sections only
 */
export function useCourseForm(
  courseId: string,
  form: UseFormReturn<CourseFormData>,
  transformResponse: (course: CourseResponse) => CourseFormData | null
): CourseFormHookReturn {
  // Initialize change detector
  const changeDetector = useMemo(() => new ChangeDetector(), []);

  // Form state management
  const {
    isSaving,
    setIsSaving,
    isDirty,
    checkIsDirty,
    getChangedSections,
    getChangedLessonContent,
    initializeBaseline,
    setupChangeDetection,
    updateContentBaselines,
  } = useFormStateManager(form, changeDetector);

  // Save mutation
  const saveCourseMutation = useSaveMutation(
    courseId,
    getChangedSections,
    getChangedLessonContent
  );

  // Manual save
  const save = useCallback(async (): Promise<SaveResult> => {
    const changedSections = getChangedSections();
    const changedContent = getChangedLessonContent();

    if (changedSections.length === 0 && changedContent.length === 0) {
      toast.success('No changes to save');
      return { success: true, savedSections: [] };
    }

    setIsSaving(true);
    try {
      const result = await saveCourseMutation.mutateAsync(form.getValues());

      // Handle successful save
      handleSuccessfulSave(result);

      return { success: true, savedSections: result.savedSections };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save',
      };
    } finally {
      setIsSaving(false);
    }
  }, [
    getChangedSections,
    getChangedLessonContent,
    form,
    saveCourseMutation,
    setIsSaving,
  ]);

  // Auto-save
  const autoSave = useCallback(async (): Promise<boolean> => {
    const changedSections = getChangedSections();
    const changedContent = getChangedLessonContent();

    if (changedSections.length === 0 && changedContent.length === 0) {
      return true;
    }

    setIsSaving(true);
    try {
      const result = await saveCourseMutation.mutateAsync(form.getValues());
      handleSuccessfulSave(result);
      return true;
    } catch {
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [
    getChangedSections,
    getChangedLessonContent,
    form,
    saveCourseMutation,
    setIsSaving,
  ]);

  // Handle successful save
  const handleSuccessfulSave = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (result: { savedSections: string[]; course: CourseResponse | null }) => {
      const { savedSections, course } = result;

      // Update form with fresh server data when we have a course response
      if (course) {
        const transformedData = transformResponse(course);
        if (transformedData) {
          // For curriculum saves, we need to be more careful about preserving existing video content
          if (savedSections?.includes('curriculum-and-resources')) {
            // Merge curriculum data intelligently, preserving video content that's already processed
            const currentData = form.getValues();
            const mergedData = mergeCurriculumData(
              transformedData,
              currentData
            );

            form.reset(mergedData);
            initializeBaseline(mergedData);
          } else {
            // For non-curriculum saves, do a full reset
            form.reset(transformedData);
            initializeBaseline(transformedData);
          }
        }
      } else {
        // Fallback: Update baselines without form reset (for lesson-content only saves)
        const currentData = form.getValues();

        if (savedSections?.includes('course-info')) {
          changeDetector.setBaselines({ ...currentData });
        }
        if (savedSections?.includes('pricing')) {
          changeDetector.setBaselines({ ...currentData });
        }
        if (savedSections?.includes('curriculum-and-resources')) {
          changeDetector.setBaselines({ ...currentData });
        }
        if (savedSections?.includes('instructors')) {
          changeDetector.setBaselines({ ...currentData });
        }

        // Update content baselines
        if (savedSections?.includes('lesson-content')) {
          const changedContent = getChangedLessonContent();
          updateContentBaselines(changedContent);
        }
      }
    },
    [
      form,
      transformResponse,
      initializeBaseline,
      changeDetector,
      getChangedLessonContent,
      updateContentBaselines,
    ]
  );

  return {
    isSaving,
    isDirty,
    save,
    autoSave,
    initializeBaseline,
    setupChangeDetection,
    checkIsDirty,
  };
}
