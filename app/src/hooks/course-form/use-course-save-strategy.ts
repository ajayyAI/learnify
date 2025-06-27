import { toast } from '@/components/ui/sonner';
import type { CourseFormData } from '@/hooks/course-form/schema';
import {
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

export type SaveOperation = 'manual-save' | 'publish';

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
    // Placeholder for curriculum save
    return {
      success: false,
      error: 'Curriculum save not yet implemented',
    };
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

// Track user changes (not initial load changes)
function useUserChangeTracking() {
  const [userChangedSections, setUserChangedSections] = useState<
    Set<CourseSection>
  >(new Set());

  const markSectionChanged = useCallback((section: CourseSection) => {
    setUserChangedSections((prev) => {
      if (prev.has(section)) return prev; // No change needed
      const newSet = new Set(prev);
      newSet.add(section);
      return newSet;
    });
  }, []);

  const markSectionSaved = useCallback((section: CourseSection) => {
    setUserChangedSections((prev) => {
      if (!prev.has(section)) return prev; // No change needed
      const newSet = new Set(prev);
      newSet.delete(section);
      return newSet;
    });
  }, []);

  const clearAllChanges = useCallback(() => {
    setUserChangedSections(new Set());
  }, []);

  const hasChangedSections = userChangedSections.size > 0;

  return {
    userChangedSections,
    hasChangedSections,
    markSectionChanged,
    markSectionSaved,
    clearAllChanges,
  };
}

// Main save strategy hook
export function useCourseSaveStrategy(courseId: string) {
  const queryClient = useQueryClient();
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);

  const {
    userChangedSections,
    hasChangedSections,
    markSectionChanged,
    markSectionSaved,
    clearAllChanges,
  } = useUserChangeTracking();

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
        markSectionSaved(section);

        // Only invalidate query if not skipped (for batch operations)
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

      // Determine which sections to save
      const sectionsToSave =
        specificSections || Array.from(userChangedSections);

      // Filter to only implemented sections
      const implementedSections = sectionsToSave.filter((section) =>
        ['courseInfo', 'pricing', 'instructor'].includes(section)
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
    [saveSection, userChangedSections]
  );

  // Save specific section only
  const saveSingleSection = useCallback(
    async (section: CourseSection, formData: CourseFormData) => {
      if (saveSection.isPending) {
        toast.error('Save already in progress');
        return { success: false, error: 'Save already in progress' };
      }

      if (!['courseInfo', 'pricing', 'instructor'].includes(section)) {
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
      if (hasChangedSections) {
        await saveChangedSections(formData);
      }

      // Then publish (placeholder)
      toast.error('Publishing not yet implemented');
      throw new Error('Publishing not yet implemented');
    },
    [hasChangedSections, saveChangedSections]
  );

  const isSaving = saveSection.isPending;

  return {
    // State
    isSaving,
    hasChangedSections,
    changedSections: Array.from(userChangedSections),
    lastSaveError,

    // Actions
    saveChangedSections,
    saveSingleSection,
    saveAndPublish,
    markSectionChanged,

    // Legacy alias for backwards compatibility
    saveAllChanges: saveChangedSections,

    // Utilities
    clearAllChanges,
  };
}
