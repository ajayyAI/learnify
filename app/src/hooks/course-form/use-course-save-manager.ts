import { toast } from '@/components/ui/sonner';
import type { CourseFormData } from '@/hooks/course-form/schema';
import {
  type CurriculumUpdateData,
  updateCourseCurriculum,
  updateCourseInfo,
  updateCourseInstructors,
  updateCoursePricing,
} from '@/services/course-admin-service';
import type {
  CourseInfoData,
  CourseSection,
  PricingData,
  SaveResult,
} from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { useFormSectionTracker } from './use-form-section-tracker';

export type SaveOperation = 'manual-save' | 'publish';

// Transform client curriculum data to server format
function transformCurriculumToServerFormat(
  curriculum: CourseFormData['curriculum']
): CurriculumUpdateData {
  return {
    chapters: curriculum.chapters.map((chapter, chapterIndex) => ({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description || undefined,
      displayOrder: chapter.order || chapterIndex + 1,
      lessons: chapter.lessons.map((lesson, lessonIndex) => ({
        id: lesson.id,
        title: lesson.title,
        description: lesson.description || undefined,
        contentType: lesson.contentType,
        displayOrder: lesson.order || lessonIndex + 1,
        isFreePreview: lesson.isFreePreview,
      })),
    })),
  };
}

// API implementation
const courseAPI = {
  saveCourseInfo: async (
    courseId: string,
    data: CourseInfoData
  ): Promise<SaveResult> => {
    const response = await updateCourseInfo(courseId, data);

    if (response.success && response.data) {
      return { success: true };
    } else {
      return {
        success: false,
        error: response.error || 'Failed to save course info',
      };
    }
  },

  savePricing: async (
    courseId: string,
    data: PricingData
  ): Promise<SaveResult> => {
    const response = await updateCoursePricing(courseId, data);

    if (response.success && response.data) {
      return { success: true };
    } else {
      return {
        success: false,
        error: response.error || 'Failed to save pricing',
      };
    }
  },

  saveCurriculum: async (
    courseId: string,
    data: CourseFormData['curriculum']
  ): Promise<SaveResult> => {
    try {
      const transformedData = transformCurriculumToServerFormat(data);
      const response = await updateCourseCurriculum(courseId, transformedData);

      if (response.success && response.data) {
        return { success: true };
      } else {
        return {
          success: false,
          error: response.error || 'Failed to save curriculum',
        };
      }
    } catch (error) {
      // Handle specific curriculum update errors
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to save curriculum';

      if (
        errorMessage.includes('Cannot delete') ||
        errorMessage.includes('Cannot reorder') ||
        errorMessage.includes('Too many changes')
      ) {
        return {
          success: false,
          error: errorMessage,
        };
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  },

  saveInstructor: async (
    courseId: string,
    data: CourseFormData['instructor']
  ): Promise<SaveResult> => {
    const response = await updateCourseInstructors(courseId, data);

    if (response.success && response.data) {
      return { success: true };
    } else {
      return {
        success: false,
        error: response.error || 'Failed to save instructors',
      };
    }
  },
};

/**
 * @typedef {ReturnType<typeof useFormSectionTracker>} FormSectionTracker
 */

/**
 * @function useCourseSaveManager
 * @description Manages the logic for saving and publishing course data.
 * This hook is responsible for making API calls to update different sections of the course.
 * It integrates with `useFormSectionTracker` to only save sections that have actual changes.
 *
 * @param {string} courseId - The ID of the course being edited.
 * @param {UseFormReturn<CourseFormData>} form - The React Hook Form instance.
 * @param {FormSectionTracker} tracker - The form section tracker instance.
 *
 * @returns An object containing the save manager's state and methods:
 * - `isSaving`: A boolean indicating if a save operation is in progress.
 * - `lastSaveError`: The error message from the last failed save operation.
 * - `saveChangedSections`: A function to save all sections that have unsaved changes.
 * - `saveSingleSection`: A function to save a specific section.
 * - `saveAndPublish`: A function to save all changes and then publish the course.
 */
export function useCourseSaveManager(
  courseId: string,
  form: UseFormReturn<CourseFormData>,
  tracker: ReturnType<typeof useFormSectionTracker>
) {
  const queryClient = useQueryClient();
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);

  // Individual section save mutation
  const saveSection = useMutation({
    mutationFn: async ({
      section,
      data,
      skipInvalidation = false,
    }: {
      section: CourseSection;
      data: CourseFormData[CourseSection];
      skipInvalidation?: boolean;
    }) => {
      setLastSaveError(null);

      switch (section) {
        case 'courseInfo':
          return courseAPI.saveCourseInfo(courseId, data as CourseInfoData);
        case 'pricing':
          return courseAPI.savePricing(courseId, data as PricingData);
        case 'curriculum':
          return courseAPI.saveCurriculum(
            courseId,
            data as CourseFormData['curriculum']
          );
        case 'instructor':
          return courseAPI.saveInstructor(
            courseId,
            data as CourseFormData['instructor']
          );
        default:
          throw new Error(`Unknown section: ${section}`);
      }
    },
    onSuccess: (result, { section, skipInvalidation }) => {
      if (result.success) {
        tracker.markSectionSaved(section);

        if (!skipInvalidation) {
          queryClient.invalidateQueries({
            queryKey: ['admin', 'courses', courseId],
          });
        }
      } else {
        throw new Error(result.error || 'Save failed');
      }
    },
    onError: (error: Error, { section }) => {
      setLastSaveError(error.message);
      toast.error(`Failed to save ${section}: ${error.message}`);
    },
  });

  // Manual save only changed sections (more efficient)
  const saveChangedSections = useCallback(
    async (formData: CourseFormData, specificSections?: CourseSection[]) => {
      if (saveSection.isPending) {
        toast.error('Save already in progress');
        return { success: false, error: 'Save already in progress' };
      }

      // Determine which sections to save from the tracker
      const sectionsToSave = specificSections || tracker.getChangedSections();

      // Filter to only implemented sections
      const implementedSections = sectionsToSave.filter((section) =>
        ['courseInfo', 'pricing', 'curriculum', 'instructor'].includes(section)
      );

      if (implementedSections.length === 0) {
        toast.success('No changes to save');
        return { success: true, message: 'No changes to save' };
      }

      try {
        // Save sections sequentially to avoid conflicts, but batch invalidations
        const results: Array<{
          section: CourseSection;
          success: boolean;
          error?: string;
        }> = [];

        for (const section of implementedSections) {
          try {
            const sectionData = formData[section];
            // Skip invalidation for all but the last section to batch them
            const isLastSection =
              section === implementedSections[implementedSections.length - 1];
            await saveSection.mutateAsync({
              section,
              data: sectionData,
              skipInvalidation: !isLastSection,
            });
            results.push({ section, success: true });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Unknown error';
            results.push({ section, success: false, error: errorMessage });
          }
        }

        // Check if all saves were successful
        const failedSaves = results.filter((r) => !r.success);
        if (failedSaves.length > 0) {
          const errorSections = failedSaves.map((r) => r.section).join(', ');
          throw new Error(`Failed to save: ${errorSections}`);
        }

        return { success: true, savedSections: implementedSections };
      } catch (error) {
        console.error('Error in saveChangedSections:', error);
        throw error;
      }
    },
    [saveSection, tracker]
  );

  // Save specific section only
  const saveSingleSection = useCallback(
    async (section: CourseSection, formData: CourseFormData) => {
      if (saveSection.isPending) {
        toast.error('Save already in progress');
        return { success: false, error: 'Save already in progress' };
      }

      if (
        !['courseInfo', 'pricing', 'curriculum', 'instructor'].includes(section)
      ) {
        toast.error(`${section} save not yet implemented`);
        return { success: false, error: `${section} save not yet implemented` };
      }

      try {
        const sectionData = formData[section];
        await saveSection.mutateAsync({ section, data: sectionData });
        return { success: true, savedSection: section };
      } catch (error) {
        console.error(`Error saving ${section}:`, error);
        throw error;
      }
    },
    [saveSection]
  );

  // Save and publish (placeholder)
  const saveAndPublish = useCallback(
    async (formData: CourseFormData) => {
      // First save any pending changes
      if (tracker.hasChangedSections) {
        await saveChangedSections(formData);
      }

      // Then publish (placeholder)
      toast.error('Publishing not yet implemented');
      throw new Error('Publishing not yet implemented');
    },
    [tracker.hasChangedSections, saveChangedSections]
  );

  const isSaving = saveSection.isPending;

  return {
    // State
    isSaving,
    lastSaveError,

    // Actions
    saveChangedSections,
    saveSingleSection,
    saveAndPublish,
  };
}
