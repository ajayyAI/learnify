import { toast } from '@/components/ui/sonner';
import type { CourseFormData } from '@/hooks/course-form/schema';
import {
  type CurriculumUpdateData,
  type ResourceUpdateData,
  updateCourseCurriculum,
  updateCourseInfo,
  updateCourseInstructors,
  updateCoursePricing,
  updateCourseResources,
  updateLessonDocumentContents,
} from '@/services/course-admin-service';
import { confirmAssetUpload } from '@/services/asset-service';
import type { CourseInfoData, CourseResponse, PricingData } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'lodash';
import { useCallback, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';

interface SaveResult {
  success: boolean;
  error?: string;
  savedSections?: string[];
}

type CourseSection = 'courseInfo' | 'pricing' | 'curriculum' | 'instructor' | 'resources';

/**
 * Smart course save hook with efficient change detection
 * Only saves sections that have actually changed since last save
 */
export function useSimpleCourseSave(
  courseId: string,
  form: UseFormReturn<CourseFormData>,
  transformResponse: (course: CourseResponse) => CourseFormData | null
) {
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);

  // Track if form is dirty (has unsaved changes)
  const [isDirty, setIsDirty] = useState(false);

  // Store baselines for each section to detect changes
  const sectionBaselinesRef = useRef<{
    courseInfo?: CourseFormData['courseInfo'];
    pricing?: CourseFormData['pricing'];
    curriculum?: CourseFormData['curriculum'];
    instructor?: CourseFormData['instructor'];
  }>({});

  // Store content baselines for each lesson to detect content changes
  const contentBaselinesRef = useRef<
    Map<
      string,
      {
        body?: string;
        format?: string;
        wordCount?: number;
        estimatedReadTime?: number;
      }
    >
  >(new Map());

  // Store resource baselines for each lesson to detect resource changes
  const resourceBaselinesRef = useRef<
    Map<string, Array<{
      id?: string;
      type: 'INTERNAL' | 'EXTERNAL';
      title: string;
      assetId?: string;
      externalUrl?: string;
    }>>
  >(new Map());

  const getStructuralCurriculum = useCallback(
    (curriculum: CourseFormData['curriculum']) => {
      const cloned = structuredClone(curriculum);
      cloned.chapters.forEach((chapter) => {
        chapter.lessons.forEach((lesson) => {
          if (
            lesson.contentType === 'DOCUMENT' &&
            lesson.content?.contentType === 'DOCUMENT'
          ) {
            lesson.content.body = '';
          }
          // Remove resources from structural comparison
          lesson.resources = [];
        });
      });
      return cloned;
    },
    []
  );

  // Get lessons with changed content
  const getChangedLessonContent = useCallback(() => {
    const currentData = form.getValues();
    const contentBaselines = contentBaselinesRef.current;
    const changedLessons: Array<{
      lessonId: string;
      body: string;
      format?: 'html';
      wordCount?: number;
      estimatedReadTime?: number;
    }> = [];

    // Check all document lessons for content changes
    currentData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id?.startsWith('c') &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT' &&
          lesson.content.body?.trim()
        ) {
          const currentContent = {
            body: lesson.content.body || '',
            format: (lesson.content.format || 'html') as 'html',
            wordCount: lesson.content.wordCount,
            estimatedReadTime: lesson.content.estimatedReadTime,
          };

          const baseline = contentBaselines.get(lesson.id);

          // If no baseline exists or content has changed, include it
          if (!baseline || !isEqual(currentContent, baseline)) {
            changedLessons.push({
              lessonId: lesson.id,
              ...currentContent,
            });
          }
        }
      });
    });

    return changedLessons;
  }, [form]);

  // Get lessons with changed resources
  const getChangedLessonResources = useCallback(() => {
    const currentData = form.getValues();
    const resourceBaselines = resourceBaselinesRef.current;
    const changedResources: Array<{
      lessonId: string;
      id?: string;
      type: 'INTERNAL' | 'EXTERNAL';
      title: string;
      assetId?: string;
      externalUrl?: string;
      _pendingConfirmation?: boolean;
      _uploadError?: string;
    }> = [];

    // Check all lessons for resource changes
    currentData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (lesson.id?.startsWith('c') && lesson.resources) {
          const currentResources = lesson.resources.map(resource => ({
            id: resource.id,
            type: resource.type,
            title: resource.title,
            assetId: resource.assetId,
            externalUrl: resource.externalUrl,
          }));

          const baseline = resourceBaselines.get(lesson.id);

          // If no baseline exists or resources have changed, include all resources
          if (!baseline || !isEqual(currentResources, baseline)) {
            lesson.resources.forEach(resource => {
              changedResources.push({
                lessonId: lesson.id!,
                id: resource.id,
                type: resource.type,
                title: resource.title,
                assetId: resource.assetId,
                externalUrl: resource.externalUrl,
                _pendingConfirmation: resource._pendingConfirmation,
                _uploadError: resource._uploadError,
              });
            });
          }
        }
      });
    });

    return changedResources;
  }, [form]);

  // Check if form has unsaved changes
  const checkIsDirty = useCallback(() => {
    const currentData = form.getValues();
    const baselines = sectionBaselinesRef.current;

    // Check each section for changes
    const hasInfoChanges = !isEqual(
      currentData.courseInfo,
      baselines.courseInfo
    );
    const hasPricingChanges = !isEqual(currentData.pricing, baselines.pricing);
    const hasInstructorChanges = !isEqual(
      currentData.instructor,
      baselines.instructor
    );
    const hasCurriculumStructureChanges = !isEqual(
      getStructuralCurriculum(currentData.curriculum),
      getStructuralCurriculum(baselines.curriculum || { chapters: [] })
    );

    const changedContent = getChangedLessonContent();
    const hasContentChanges = changedContent.length > 0;

    const changedResources = getChangedLessonResources();
    const hasResourceChanges = changedResources.length > 0;

    const hasChanges =
      hasInfoChanges ||
      hasPricingChanges ||
      hasInstructorChanges ||
      hasCurriculumStructureChanges ||
      hasContentChanges ||
      hasResourceChanges;

    setIsDirty(hasChanges);
    return hasChanges;
  }, [form, getChangedLessonContent, getChangedLessonResources, getStructuralCurriculum]);

  // Get which sections have changed
  const getChangedSections = useCallback((): CourseSection[] => {
    const currentData = form.getValues();
    const baselines = sectionBaselinesRef.current;
    const changedSections: CourseSection[] = [];

    if (!isEqual(currentData.courseInfo, baselines.courseInfo)) {
      changedSections.push('courseInfo');
    }
    if (!isEqual(currentData.pricing, baselines.pricing)) {
      changedSections.push('pricing');
    }

    // For curriculum, we separate structural changes from document content changes.
    // Document content changes are handled by `getChangedLessonContent`.
    if (
      !isEqual(
        getStructuralCurriculum(currentData.curriculum),
        getStructuralCurriculum(
          sectionBaselinesRef.current.curriculum || {
            chapters: [],
          }
        )
      )
    ) {
      changedSections.push('curriculum');
    }

    if (!isEqual(currentData.instructor, baselines.instructor)) {
      changedSections.push('instructor');
    }

    // Check for resource changes
    const changedResources = getChangedLessonResources();
    if (changedResources.length > 0) {
      changedSections.push('resources');
    }

    return changedSections;
  }, [form, getStructuralCurriculum, getChangedLessonResources]);

  // Transform curriculum data to server format
  const transformCurriculum = useCallback(
    (curriculum: CourseFormData['curriculum']): CurriculumUpdateData => {
      return {
        chapters: curriculum.chapters.map((chapter, chapterIndex) => ({
          id: chapter.id,
          title: chapter.title,
          description: chapter.description || undefined,
          displayOrder: chapter.order || chapterIndex + 1,
          lessons: chapter.lessons.map((lesson, lessonIndex) => {
            const isValidId =
              lesson.id &&
              !lesson.id.startsWith('lesson-') &&
              !lesson.id.startsWith('temp');
            return {
              id: isValidId ? lesson.id : undefined,
              title: lesson.title,
              description: lesson.description || undefined,
              contentType: lesson.contentType,
              displayOrder: lesson.order || lessonIndex + 1,
              isFreePreview: lesson.isFreePreview,
            };
          }),
        })),
      };
    },
    []
  );

  // Transform resource data to server format
  const transformResources = useCallback(
    (resources: Array<{
      lessonId: string;
      id?: string;
      type: 'INTERNAL' | 'EXTERNAL';
      title: string;
      assetId?: string;
      externalUrl?: string;
      _pendingConfirmation?: boolean;
      _uploadError?: string;
    }>): ResourceUpdateData => {
      return {
        resources: resources.filter(resource => !resource._uploadError), // Filter out errored resources
      };
    },
    []
  );

  // Save only changed sections
  const saveCourseMutation = useMutation({
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    mutationFn: async (formData: CourseFormData) => {
      const changedSections = getChangedSections();
      const changedContent = getChangedLessonContent();
      const changedResources = getChangedLessonResources();
      const results: string[] = [];

      if (changedSections.length === 0 && changedContent.length === 0 && changedResources.length === 0) {
        return { savedSections: [], course: null };
      }

      let latestCourse: CourseResponse | null = null;

      // Save only the sections that have changed
      for (const section of changedSections) {
        switch (section) {
          case 'courseInfo': {
            const courseInfoResult = await updateCourseInfo(
              courseId,
              formData.courseInfo as CourseInfoData
            );
            if (!courseInfoResult.success) {
              throw new Error(
                courseInfoResult.error || 'Failed to save course info'
              );
            }
            latestCourse = courseInfoResult.data;
            results.push('course-info');
            break;
          }
          case 'pricing': {
            const pricingResult = await updateCoursePricing(
              courseId,
              formData.pricing as PricingData
            );
            if (!pricingResult.success) {
              throw new Error(pricingResult.error || 'Failed to save pricing');
            }
            latestCourse = pricingResult.data;
            results.push('pricing');
            break;
          }
          case 'curriculum': {
            const curriculumResult = await updateCourseCurriculum(
              courseId,
              transformCurriculum(formData.curriculum)
            );
            if (!curriculumResult.success) {
              throw new Error(
                curriculumResult.error || 'Failed to save curriculum'
              );
            }
            latestCourse = curriculumResult.data;
            results.push('curriculum');
            break;
          }
          case 'instructor': {
            const instructorsResult = await updateCourseInstructors(
              courseId,
              formData.instructor
            );
            if (!instructorsResult.success) {
              throw new Error(
                instructorsResult.error || 'Failed to save instructors'
              );
            }
            latestCourse = instructorsResult.data;
            results.push('instructors');
            break;
          }
          case 'resources': {
            // First, confirm any pending asset uploads
            const pendingConfirmations = changedResources.filter(
              resource => resource._pendingConfirmation && resource.assetId
            );

            for (const resource of pendingConfirmations) {
              if (resource.assetId) {
                await confirmAssetUpload(resource.assetId);
              }
            }

            // Then save the resources
            const resourcesResult = await updateCourseResources(
              courseId,
              transformResources(changedResources)
            );
            if (!resourcesResult.success) {
              throw new Error(
                resourcesResult.error || 'Failed to save resources'
              );
            }
            latestCourse = resourcesResult.data;
            results.push('resources');
            break;
          }
          default: {
            break;
          }
        }
      }

      // Save only changed lesson document content
      if (changedContent.length > 0) {
        await updateLessonDocumentContents(courseId, changedContent);
        results.push('lesson-content');
      }

      return { savedSections: results, course: latestCourse };
    },
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    onSuccess: ({ savedSections, course }) => {
      // Only do full form reset for critical sections that need backend data
      const needsFullReset =
        course &&
        (savedSections?.includes('course-info') ||
          savedSections?.includes('pricing'));

      if (needsFullReset) {
        const transformedData = transformResponse(course as CourseResponse);
        if (transformedData) {
          form.reset(transformedData);
          initializeBaseline(transformedData);
        }
      } else {
        // For curriculum and other saves, just update baselines without form reset
        // This preserves video content status and other form state
        const currentData = form.getValues();

        // Update baselines for saved sections
        if (savedSections?.includes('course-info')) {
          sectionBaselinesRef.current.courseInfo = structuredClone(
            currentData.courseInfo
          );
        }
        if (savedSections?.includes('pricing')) {
          sectionBaselinesRef.current.pricing = structuredClone(
            currentData.pricing
          );
        }
        if (savedSections?.includes('curriculum')) {
          sectionBaselinesRef.current.curriculum = structuredClone(
            currentData.curriculum
          );
        }
        if (savedSections?.includes('instructors')) {
          sectionBaselinesRef.current.instructor = structuredClone(
            currentData.instructor
          );
        }

        // Update content baselines for document lessons
        if (savedSections?.includes('lesson-content')) {
        const newContentBaselines = contentBaselinesRef.current;
        const changedContent = getChangedLessonContent();
        changedContent.forEach((savedLesson) => {
          const lessonInForm = currentData.curriculum.chapters
            .flatMap((c) => c.lessons)
            .find((l) => l.id === savedLesson.lessonId);

          if (
            lessonInForm &&
            lessonInForm.contentType === 'DOCUMENT' &&
            lessonInForm.content?.contentType === 'DOCUMENT'
          ) {
            newContentBaselines.set(lessonInForm.id as string, {
              body: lessonInForm.content.body || '',
              format: lessonInForm.content.format || 'html',
              wordCount: lessonInForm.content.wordCount,
              estimatedReadTime: lessonInForm.content.estimatedReadTime,
            });
          }
        });
        contentBaselinesRef.current = newContentBaselines;
        }

        // Update resource baselines for lessons
        if (savedSections?.includes('resources')) {
          const newResourceBaselines = resourceBaselinesRef.current;
          const changedResources = getChangedLessonResources();
          
          // Group resources by lesson ID
          const resourcesByLesson = new Map<string, Array<{
            id?: string;
            type: 'INTERNAL' | 'EXTERNAL';
            title: string;
            assetId?: string;
            externalUrl?: string;
          }>>();

          changedResources.forEach((resource) => {
            if (!resourcesByLesson.has(resource.lessonId)) {
              resourcesByLesson.set(resource.lessonId, []);
            }
            resourcesByLesson.get(resource.lessonId)!.push({
              id: resource.id,
              type: resource.type,
              title: resource.title,
              assetId: resource.assetId,
              externalUrl: resource.externalUrl,
            });
          });

          // Update baselines for each lesson
          resourcesByLesson.forEach((resources, lessonId) => {
            newResourceBaselines.set(lessonId, resources);
          });

          resourceBaselinesRef.current = newResourceBaselines;
        }
      }

      setIsDirty(false);
      setLastSaveError(null);

      // Update query cache and invalidate to trigger UI updates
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
      setLastSaveError(error.message);
      toast.error(`Failed to save course: ${error.message}`);
    },
    onSettled: () => {
      setIsSaving(false);
    },
  });

  // Manual save function
  const save = useCallback(async (): Promise<SaveResult> => {
    const changedSections = getChangedSections();
    const changedContent = getChangedLessonContent();
    const changedResources = getChangedLessonResources();

    if (changedSections.length === 0 && changedContent.length === 0 && changedResources.length === 0) {
      toast.success('No changes to save', {
        description: 'All changes are already saved.',
        duration: 2000,
      });
      return { success: true, savedSections: [] };
    }

    setIsSaving(true);
    setLastSaveError(null);

    try {
      const formData = form.getValues();
      const result = await saveCourseMutation.mutateAsync(formData);
      return { success: true, savedSections: result.savedSections };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save',
      };
    }
  }, [getChangedSections, getChangedLessonContent, getChangedLessonResources, form, saveCourseMutation]);

  // Auto-save when navigating (only if dirty)
  const autoSave = useCallback(async (): Promise<boolean> => {
    const changedSections = getChangedSections();
    const changedContent = getChangedLessonContent();
    const changedResources = getChangedLessonResources();

    if (changedSections.length === 0 && changedContent.length === 0 && changedResources.length === 0) {
      return true; // No changes, consider it "saved"
    }

    setIsSaving(true);
    try {
      const formData = form.getValues();
      await saveCourseMutation.mutateAsync(formData);
      return true;
    } catch (_error) {
      return false;
    }
  }, [getChangedSections, getChangedLessonContent, getChangedLessonResources, form, saveCourseMutation]);

  // Initialize baseline when course data is loaded
  const initializeBaseline = useCallback((courseData: CourseFormData) => {
    sectionBaselinesRef.current = {
      courseInfo: structuredClone(courseData.courseInfo),
      pricing: structuredClone(courseData.pricing),
      curriculum: structuredClone(courseData.curriculum),
      instructor: structuredClone(courseData.instructor),
    };

    // Initialize content baselines
    const initialContentBaselines = new Map();
    courseData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          !lesson.id.startsWith('lesson-') &&
          !lesson.id.startsWith('temp') &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          initialContentBaselines.set(lesson.id, {
            body: lesson.content.body || '',
            format: lesson.content.format || 'html',
            wordCount: lesson.content.wordCount,
            estimatedReadTime: lesson.content.estimatedReadTime,
          });
        }
      });
    });
    contentBaselinesRef.current = initialContentBaselines;

    // Initialize resource baselines
    const initialResourceBaselines = new Map();
    courseData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          !lesson.id.startsWith('lesson-') &&
          !lesson.id.startsWith('temp') &&
          lesson.resources
        ) {
          initialResourceBaselines.set(lesson.id, lesson.resources.map(resource => ({
            id: resource.id,
            type: resource.type,
            title: resource.title,
            assetId: resource.assetId,
            externalUrl: resource.externalUrl,
          })));
        }
      });
    });
    resourceBaselinesRef.current = initialResourceBaselines;

    setIsDirty(false);
  }, []);

  // Set up form change detection
  const setupChangeDetection = useCallback(() => {
    const subscription = form.watch(() => {
      // Debounce change detection to avoid excessive checks
      setTimeout(() => {
        checkIsDirty();
      }, 100);
    });

    return subscription.unsubscribe;
  }, [form, checkIsDirty]);

  return {
    // State
    isSaving,
    isDirty,
    lastSaveError,

    // Actions
    save,
    autoSave,
    initializeBaseline,
    setupChangeDetection,
    checkIsDirty,

    // Debug helpers
    getChangedSections: () => getChangedSections(),
    getChangedLessonContent: () => getChangedLessonContent(),
    getChangedLessonResources: () => getChangedLessonResources(),
  };
}
