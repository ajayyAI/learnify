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
  getChangedLessonContent: () => ChangedLessonContent[]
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

      if (changedSections.length === 0 && changedContent.length === 0) {
        return { savedSections: [], course: null };
      }

      let latestCourse: CourseResponse | null = null;

      // Save changed sections
      for (const section of changedSections) {
        switch (section) {
          case 'courseInfo': {
            const result = await updateCourseInfo(
              courseId,
              formData.courseInfo as CourseInfoData
            );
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
