import { safeTransformCourseResponse } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/utils/course-transformation';
import { toast } from '@/components/ui/sonner';
import type { ApiClientResponse } from '@/lib/api';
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
import { STEP_CONFIGS, type StepKey, type StepSaveResult } from './types';

/**
 * Clean step saving logic
 * Each step has focused save operations
 */
export function useStepSaver(
  courseId: string,
  assetManager: UseAssetManagerResult,
  options?: {
    onFormReinitialize?: (courseData: CourseFormData) => void;
  }
) {
  const queryClient = useQueryClient();

  const saveStep = useMutation({
    mutationFn: async ({
      stepKey,
      formData,
    }: {
      stepKey: StepKey;
      formData: CourseFormData;
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: o
    }): Promise<StepSaveResult> => {
      try {
        // Handle assets first if this step has them
        const stepConfig = STEP_CONFIGS[stepKey];
        let assetIds: { thumbnailId?: string; promoVideoId?: string } = {};

        if (stepConfig.hasAssets && assetManager.state.pendingAssets.size > 0) {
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

          assetManager.reset();
        }

        // Delete marked assets
        if (assetManager.state.deletedAssets.size > 0) {
          await assetManager.deleteMarkedAssets();
        }

        // Save step data
        const response = await saveStepData(
          stepKey,
          formData,
          courseId,
          assetIds
        );

        if (!response?.success) {
          const errorMessage =
            'error' in response
              ? response.error
              : `Failed to save ${stepConfig.displayName}`;
          throw new Error(
            errorMessage || `Failed to save ${stepConfig.displayName}`
          );
        }

        return {
          success: true,
          courseData: 'data' in response ? response.data : undefined,
          needsDocumentSave:
            'needsDocumentSave' in response
              ? Boolean(response.needsDocumentSave)
              : undefined,
        };
      } catch (error) {
        return {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : `Failed to save ${STEP_CONFIGS[stepKey].displayName}`,
        };
      }
    },
    onSuccess: (
      { success, courseData, needsDocumentSave },
      { stepKey }
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: o
    ) => {
      if (success) {
        // Update form with fresh data if available
        if (courseData && options?.onFormReinitialize) {
          const transformedData = safeTransformCourseResponse(courseData);
          if (transformedData) {
            options.onFormReinitialize(transformedData);

            // If we need to save document content after structural changes
            if (needsDocumentSave && stepKey === 'content-upload') {
              // Wait a bit for form to be updated, then save document content
              setTimeout(async () => {
                try {
                  const documentResponse = await saveDocumentContentOnly(
                    courseId,
                    transformedData
                  );
                  if (documentResponse.success) {
                    toast.success('Document content saved successfully!');
                  }
                } catch (_error) {
                  toast.error('Failed to save document content');
                }
              }, 100);
            }
          }
        }

        queryClient.invalidateQueries({
          queryKey: ['admin', 'courses', courseId],
        });
        toast.success(
          `${STEP_CONFIGS[stepKey].displayName} saved successfully!`
        );
      }
    },
    onError: (error: Error, { stepKey }) => {
      toast.error(
        `Failed to save ${STEP_CONFIGS[stepKey].displayName}: ${error.message}`
      );
    },
  });

  return {
    saveStep: saveStep.mutateAsync,
    isSaving: saveStep.isPending,
  };
}

/**
 * Step-specific save operations
 */
async function saveStepData(
  stepKey: StepKey,
  formData: CourseFormData,
  courseId: string,
  assetIds: { thumbnailId?: string; promoVideoId?: string }
): Promise<
  | ApiClientResponse<CourseResponse>
  // biome-ignore  lint/suspicious/noExplicitAny: no
  | { success: boolean; error?: string; data?: any; status?: number }
> {
  switch (stepKey) {
    case 'course-info': {
      const courseInfoData = {
        ...formData.courseInfo,
        ...(assetIds.thumbnailId && {
          thumbnail: { id: assetIds.thumbnailId },
        }),
        ...(assetIds.promoVideoId && {
          promoVideo: { id: assetIds.promoVideoId },
        }),
      } as CourseInfoData;

      return await updateCourseInfo(courseId, courseInfoData);
    }

    case 'pricing-access': {
      return await updateCoursePricing(
        courseId,
        formData.pricing as PricingData
      );
    }

    case 'curriculum-structure': {
      const curriculumData = transformCurriculumData(formData.curriculum);
      return await updateCourseCurriculum(courseId, curriculumData);
    }

    case 'content-upload': {
      return await saveContentUpload(courseId, formData, stepKey);
    }

    case 'instructor-details': {
      return await updateCourseInstructors(courseId, formData.instructor);
    }

    default:
      throw new Error(`Unsupported step: ${stepKey}`);
  }
}

/**
 * Transform curriculum data for API
 */
function transformCurriculumData(curriculum: CourseFormData['curriculum']) {
  return {
    chapters: curriculum.chapters.map((chapter, chapterIndex) => ({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description || undefined,
      displayOrder: chapter.order || chapterIndex + 1,
      lessons: chapter.lessons.map((lesson, lessonIndex) => ({
        id:
          lesson.id &&
          !lesson.id.startsWith('lesson-') &&
          !lesson.id.startsWith('temp')
            ? lesson.id
            : undefined,
        title: lesson.title,
        description: lesson.description || undefined,
        contentType: lesson.contentType,
        displayOrder: lesson.order || lessonIndex + 1,
        isFreePreview: lesson.isFreePreview,
        resources: lesson.resources
          .filter((resource) => {
            if (resource.type === 'INTERNAL') return Boolean(resource.assetId);
            if (resource.type === 'EXTERNAL')
              return Boolean(resource.externalUrl?.trim());
            return false;
          })
          .map((resource) => ({
            id: resource.id,
            type: resource.type,
            title: resource.title,
            assetId: resource.assetId,
            externalUrl: resource.externalUrl,
          })),
      })),
    })),
  };
}

/**
 * Check if we should force curriculum update for content-upload step
 * This ensures resource changes (including removals) are properly saved
 */
function shouldForceCurriculumUpdate(
  stepKey: StepKey,
  formData: CourseFormData
): boolean {
  // For content-upload step, only force curriculum update if there are actual resource changes
  // Don't force it just because lessons exist - that prevents document content API calls
  if (stepKey === 'content-upload') {
    return formData.curriculum.chapters.some((chapter) =>
      chapter.lessons.some((lesson) =>
        lesson.resources.some(
          (resource) =>
            !resource.id ||
            resource.id.startsWith('resource-') ||
            resource.id.startsWith('temp')
        )
      )
    );
  }
  return false;
}

/**
 * Handle content upload step saving
 */
async function saveContentUpload(
  courseId: string,
  formData: CourseFormData,
  stepKey: StepKey = 'content-upload'
) {
  // Detect document lessons with content (including those with temporary IDs)
  const allDocumentLessons = formData.curriculum.chapters
    .flatMap((chapter) => chapter.lessons)
    .filter(
      (lesson) =>
        lesson.contentType === 'DOCUMENT' &&
        lesson.content?.contentType === 'DOCUMENT' &&
        lesson.content.body !== undefined &&
        lesson.content.body.trim() !== ''
    );

  // Only filter for lessons with real IDs for content API calls
  const documentLessonsWithRealIds = allDocumentLessons.filter(
    (lesson) =>
      lesson.id &&
      !lesson.id.startsWith('lesson-') &&
      !lesson.id.startsWith('temp')
  );

  const documentLessonsForSave = documentLessonsWithRealIds.map((lesson) => ({
    lessonId: lesson.id || '',
    body:
      lesson.content?.contentType === 'DOCUMENT'
        ? (lesson.content?.body || '').trim()
        : '',
    format: 'html' as const,
    wordCount:
      lesson.content?.contentType === 'DOCUMENT'
        ? lesson.content?.wordCount
        : undefined,
    estimatedReadTime:
      lesson.content?.contentType === 'DOCUMENT'
        ? lesson.content?.estimatedReadTime
        : undefined,
  }));

  // Check for structural changes including resource changes
  const hasStructuralChanges =
    formData.curriculum.chapters.some((chapter) =>
      chapter.lessons.some(
        (lesson) =>
          !lesson.id ||
          lesson.id.startsWith('lesson-') ||
          lesson.id.startsWith('temp') ||
          lesson.resources.some(
            (resource) =>
              !resource.id ||
              resource.id.startsWith('resource-') ||
              resource.id.startsWith('temp')
          )
      )
    ) || shouldForceCurriculumUpdate(stepKey, formData);

  // Determine if we have document content changes that need saving
  const hasDocumentContentChanges = documentLessonsForSave.length > 0;
  const hasDocumentContentWithTempIds =
    allDocumentLessons.length > documentLessonsWithRealIds.length;

  // Save based on what changed
  if (
    hasDocumentContentChanges &&
    !hasStructuralChanges &&
    !hasDocumentContentWithTempIds
  ) {
    // Only document content changed for existing lessons
    return await updateLessonDocumentContents(courseId, documentLessonsForSave);
  }

  if (hasStructuralChanges || hasDocumentContentWithTempIds) {
    // Structural changes or new lessons with content - save curriculum first, then documents
    const curriculumData = transformCurriculumData(formData.curriculum);
    const curriculumResponse = await updateCourseCurriculum(
      courseId,
      curriculumData
    );

    if (!curriculumResponse.success) {
      throw new Error(
        curriculumResponse.error || 'Failed to save curriculum structure'
      );
    }

    // Check if there are document lessons that need to be saved after form reinitialization
    const hasDocumentContent = allDocumentLessons.length > 0;

    return {
      ...curriculumResponse,
      needsDocumentSave: hasDocumentContent,
    };
  }

  // Only document content changes for existing lessons
  if (hasDocumentContentChanges) {
    return await updateLessonDocumentContents(courseId, documentLessonsForSave);
  }

  // No changes to save
  return { success: true, data: null, error: null, status: 200 };
}

/**
 * Save document content only (used after structural changes)
 */
async function saveDocumentContentOnly(
  courseId: string,
  formData: CourseFormData
) {
  // After structural changes, lessons should have real IDs, so we can filter them
  const documentLessons = formData.curriculum.chapters
    .flatMap((chapter) => chapter.lessons)
    .filter(
      (lesson) =>
        lesson.contentType === 'DOCUMENT' &&
        lesson.content?.contentType === 'DOCUMENT' &&
        lesson.content.body !== undefined &&
        lesson.content.body.trim() !== '' &&
        lesson.id &&
        !lesson.id.startsWith('lesson-') &&
        !lesson.id.startsWith('temp')
    )
    .map((lesson) => ({
      lessonId: lesson.id || '',
      body:
        lesson.content?.contentType === 'DOCUMENT'
          ? (lesson.content?.body || '').trim()
          : '',
      format: 'html' as const,
      wordCount:
        lesson.content?.contentType === 'DOCUMENT'
          ? lesson.content?.wordCount
          : undefined,
      estimatedReadTime:
        lesson.content?.contentType === 'DOCUMENT'
          ? lesson.content?.estimatedReadTime
          : undefined,
    }));

  if (documentLessons.length > 0) {
    return await updateLessonDocumentContents(courseId, documentLessons);
  }

  return { success: true };
}
