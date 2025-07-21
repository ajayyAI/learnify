import { toast } from '@/components/ui/sonner';
import {
  updateCourseCurriculum,
  updateCourseInfo,
  updateCourseInstructors,
  updateCoursePricing,
  updateLessonDocumentContents,
} from '@/services/course-admin-service';
import type { CourseInfoData, CourseResponse, PricingData } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CourseFormData } from '../schema';
import type { UseAssetManagerResult } from './asset-manager';
import { transformCurriculum } from './data-transformer';
import type {
  ChangedLessonContent,
  CourseSection,
  SaveMutationResult,
} from './types';

/**
 * Save mutation hook for course form
 */
export function useSaveMutation(
  courseId: string,
  getChangedSections: () => CourseSection[],
  getChangedLessonContent: () => ChangedLessonContent[],
  assetManager: UseAssetManagerResult
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      formData: CourseFormData
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    ): Promise<SaveMutationResult> => {
      const changedSections = getChangedSections();
      const changedContent = getChangedLessonContent();
      const results: string[] = [];

      // Check if we have pending assets to upload or delete
      const hasPendingAssets = assetManager.state.pendingAssets.size > 0;
      const hasAssetsToDelete = assetManager.state.deletedAssets.size > 0;

      if (
        changedSections.length === 0 &&
        changedContent.length === 0 &&
        !hasPendingAssets &&
        !hasAssetsToDelete
      ) {
        return { savedSections: [], course: null };
      }

      let latestCourse: CourseResponse | null = null;

      // Step 1: Delete marked assets first
      if (hasAssetsToDelete) {
        const deleteErrors = await assetManager.deleteMarkedAssets();
        if (deleteErrors.length > 0) {
          // biome-ignore lint/suspicious/noConsole: <ex>
          console.warn('Some assets failed to delete:', deleteErrors);
          // Don't fail the save for deletion errors, just log them
        }
      }

      // Step 2: Upload any pending assets
      let assetIds: { thumbnailId?: string; promoVideoId?: string } = {};
      if (hasPendingAssets) {
        const uploadResult = await assetManager.uploadPendingAssets(courseId);

        if (uploadResult.errors.length > 0) {
          throw new Error(
            `Asset upload failed: ${uploadResult.errors.join(', ')}`
          );
        }

        assetIds = {
          thumbnailId: uploadResult.thumbnailId,
          promoVideoId: uploadResult.promoVideoId,
        };

        // Clear pending assets after successful upload
        assetManager.reset();
      }

      // Save changed sections
      for (const section of changedSections) {
        switch (section) {
          case 'courseInfo': {
            // Merge asset IDs with course info data
            const courseInfoData = {
              ...formData.courseInfo,
              ...(assetIds.thumbnailId && {
                thumbnail: { id: assetIds.thumbnailId },
              }),
              ...(assetIds.promoVideoId && {
                promoVideo: { id: assetIds.promoVideoId },
              }),
            } as CourseInfoData;

            const result = await updateCourseInfo(courseId, courseInfoData);
            if (!result.success)
              throw new Error(result.error || 'Failed to save course info');
            latestCourse = result.data;
            results.push('course-info');
            break;
          }
          case 'pricing': {
            const result = await updateCoursePricing(
              courseId,
              formData.pricing as PricingData
            );
            if (!result.success)
              throw new Error(result.error || 'Failed to save pricing');
            latestCourse = result.data;
            results.push('pricing');
            break;
          }
          case 'curriculum': {
            const result = await updateCourseCurriculum(
              courseId,
              transformCurriculum(formData.curriculum)
            );
            if (!result.success)
              throw new Error(result.error || 'Failed to save curriculum');
            latestCourse = result.data;
            results.push('curriculum-and-resources');
            break;
          }
          case 'instructor': {
            const result = await updateCourseInstructors(
              courseId,
              formData.instructor
            );
            if (!result.success)
              throw new Error(result.error || 'Failed to save instructors');
            latestCourse = result.data;
            results.push('instructors');
            break;
          }
          default: {
            // biome-ignore lint/suspicious/noConsole: Debug logging for unknown section
            console.warn('Unknown section type:', section);
            break;
          }
        }
      }

      // Save changed lesson content
      if (changedContent.length > 0) {
        await updateLessonDocumentContents(courseId, changedContent);
        results.push('lesson-content');
      }

      return { savedSections: results, course: latestCourse };
    },
    onSuccess: ({ savedSections }) => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });

      if (savedSections && savedSections.length > 0) {
        toast.success('Course saved successfully!', {
          description: `Saved: ${savedSections.join(', ')}`,
          duration: 3000,
        });
      }
    },
    onError: (error: Error) => {
      toast.error(`Failed to save course: ${error.message}`);
    },
  });
}
