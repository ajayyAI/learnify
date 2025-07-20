import { toast } from '@/components/ui/sonner';
import type { CourseFormData } from '@/hooks/course-form/schema';
import {
  type CurriculumUpdateData,
  updateCourseCurriculum,
  updateCourseInfo,
  updateCourseInstructors,
  updateCoursePricing,
  updateLessonDocumentContents,
} from '@/services/course-admin-service';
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

type CourseSection = 'courseInfo' | 'pricing' | 'curriculum' | 'instructor';

/**
 * Simplified course save hook
 * - Immediate resource uploads (no pending state)
 * - Clean change detection
 * - Focused on core sections only
 */
export function useCourseForm(
  courseId: string,
  form: UseFormReturn<CourseFormData>,
  transformResponse: (course: CourseResponse) => CourseFormData | null
) {
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Store baselines for change detection
  const sectionBaselinesRef = useRef<{
    courseInfo?: CourseFormData['courseInfo'];
    pricing?: CourseFormData['pricing'];
    curriculum?: CourseFormData['curriculum'];
    instructor?: CourseFormData['instructor'];
  }>({});

  // Content baselines for document lessons
  const contentBaselinesRef = useRef<
    Map<string, { body: string; format: string }>
  >(new Map());

  // Check if form has unsaved changes
  const checkIsDirty = useCallback(() => {
    const currentData = form.getValues();
    const baselines = sectionBaselinesRef.current;

    const hasInfoChanges = !isEqual(
      currentData.courseInfo,
      baselines.courseInfo
    );
    const hasPricingChanges = !isEqual(currentData.pricing, baselines.pricing);
    const hasInstructorChanges = !isEqual(
      currentData.instructor,
      baselines.instructor
    );

    // For curriculum, check structure including resources (but not document content)
    const currentStructure = {
      chapters: currentData.curriculum.chapters.map((chapter) => ({
        ...chapter,
        lessons: chapter.lessons.map((lesson) => ({
          ...lesson,
          content:
            lesson.contentType === 'DOCUMENT' ? undefined : lesson.content, // Exclude document content
          resources: lesson.resources, // Include full resource data
        })),
      })),
    };

    const baselineStructure = baselines.curriculum
      ? {
        chapters: baselines.curriculum.chapters.map((chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) => ({
            ...lesson,
            content:
              lesson.contentType === 'DOCUMENT' ? undefined : lesson.content,
            resources: lesson.resources,
          })),
        })),
      }
      : { chapters: [] };

    const hasCurriculumChanges = !isEqual(currentStructure, baselineStructure);

    // Check document content changes
    let hasContentChanges = false;
    currentData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          const currentContent = {
            body: lesson.content.body || '',
            format: lesson.content.format || 'html',
          };
          const baseline = contentBaselinesRef.current.get(lesson.id);
          if (!baseline || !isEqual(currentContent, baseline)) {
            hasContentChanges = true;
          }
        }
      });
    });

    const hasChanges =
      hasInfoChanges ||
      hasPricingChanges ||
      hasInstructorChanges ||
      hasCurriculumChanges ||
      hasContentChanges;
    setIsDirty(hasChanges);
    return hasChanges;
  }, [form]);

  // Get changed sections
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
    if (!isEqual(currentData.instructor, baselines.instructor)) {
      changedSections.push('instructor');
    }

    // Check curriculum structure changes (including resources)
    const currentStructure = {
      chapters: currentData.curriculum.chapters.map((chapter) => ({
        ...chapter,
        lessons: chapter.lessons.map((lesson) => ({
          ...lesson,
          content:
            lesson.contentType === 'DOCUMENT' ? undefined : lesson.content,
          resources: lesson.resources, // Include full resource data
        })),
      })),
    };

    const baselineStructure = baselines.curriculum
      ? {
        chapters: baselines.curriculum.chapters.map((chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) => ({
            ...lesson,
            content:
              lesson.contentType === 'DOCUMENT' ? undefined : lesson.content,
            resources: lesson.resources,
          })),
        })),
      }
      : { chapters: [] };

    if (!isEqual(currentStructure, baselineStructure)) {
      changedSections.push('curriculum');
    }

    return changedSections;
  }, [form]);

  // Get changed lesson content
  const getChangedLessonContent = useCallback(() => {
    const currentData = form.getValues();
    const changedLessons: Array<{
      lessonId: string;
      body: string;
      format: 'html';
    }> = [];

    currentData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          const currentContent = {
            body: lesson.content.body || '',
            format: 'html' as const,
          };
          const baseline = contentBaselinesRef.current.get(lesson.id);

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

  // Transform curriculum data
  const transformCurriculum = useCallback(
    (curriculum: CourseFormData['curriculum']): CurriculumUpdateData => {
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
                // Only include complete resources
                if (resource.type === 'INTERNAL') {
                  return Boolean(resource.assetId);
                }
                if (resource.type === 'EXTERNAL') {
                  return Boolean(
                    resource.externalUrl && resource.externalUrl.trim()
                  );
                }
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
    },
    []
  );

  // Save mutation
  const saveCourseMutation = useMutation({
    mutationFn: async (formData: CourseFormData) => {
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
        }
      }

      // Save changed lesson content
      if (changedContent.length > 0) {
        await updateLessonDocumentContents(courseId, changedContent);
        results.push('lesson-content');
      }

      return { savedSections: results, course: latestCourse };
    },
    onSuccess: ({ savedSections, course }) => {
      // Update form with fresh server data when we have a course response
      if (course) {
        const transformedData = transformResponse(course);
        if (transformedData) {
          // For curriculum saves, we need to be more careful about preserving existing video content
          if (savedSections?.includes('curriculum-and-resources')) {
            // Merge curriculum data intelligently, preserving video content that's already processed
            const currentData = form.getValues();

            const mergedData = {
              ...transformedData,
              curriculum: {
                ...transformedData.curriculum,
                chapters: transformedData.curriculum.chapters.map((newChapter) => {
                  const currentChapter = currentData.curriculum.chapters.find(
                    (ch) => ch.id === newChapter.id || ch.title === newChapter.title
                  );
                  
                  if (!currentChapter) return newChapter;
                  
                  return {
                    ...newChapter,
                    lessons: newChapter.lessons.map((newLesson) => {
                      // Try to find matching lesson in current data
                      const currentLesson = currentChapter.lessons.find(
                        (l) => l.id === newLesson.id || 
                               (l.title === newLesson.title && l.contentType === newLesson.contentType)
                      );
                      
                      if (!currentLesson) return newLesson;
                      
                      // For video lessons, intelligently merge content to preserve processed video data
                      if (newLesson.contentType === 'VIDEO' && currentLesson.contentType === 'VIDEO') {
                        const currentVideoContent = currentLesson.content?.contentType === 'VIDEO' ? currentLesson.content : null;
                        const newVideoContent = newLesson.content?.contentType === 'VIDEO' ? newLesson.content : null;
                        
                        // If current lesson has better video content, preserve it
                        if (currentVideoContent && newVideoContent) {
                          const shouldPreserveCurrent = 
                            // Current is ready, new is not
                            (currentVideoContent.processingStatus === 'READY' && newVideoContent.processingStatus !== 'READY') ||
                            // Current has playback data, new doesn't
                            (currentVideoContent.videoPlaybackData?.playbackId && !newVideoContent.videoPlaybackData?.playbackId) ||
                            // Current has processing status, new doesn't
                            (currentVideoContent.processingStatus && !newVideoContent.processingStatus);
                            
                          if (shouldPreserveCurrent) {
                            return {
                              ...newLesson,
                              content: {
                                ...currentVideoContent,
                                // Update mediaAssetId if new lesson has a different one (for new lessons)
                                mediaAssetId: newVideoContent.mediaAssetId || currentVideoContent.mediaAssetId
                              }
                            };
                          }
                          
                          // Otherwise, merge the best of both
                          return {
                            ...newLesson,
                            content: {
                              ...newVideoContent,
                              contentType: 'VIDEO' as const,
                              // Preserve playback data if current has it
                              videoPlaybackData: currentVideoContent.videoPlaybackData || newVideoContent.videoPlaybackData,
                              // Preserve processing status if current is better
                              processingStatus: currentVideoContent.processingStatus === 'READY' 
                                ? currentVideoContent.processingStatus 
                                : newVideoContent.processingStatus
                            }
                          };
                        }
                        
                        // If only current has content, preserve it
                        if (currentVideoContent && !newVideoContent) {
                          return {
                            ...newLesson,
                            content: currentVideoContent
                          };
                        }
                      }
                      
                      return newLesson;
                    })
                  };
                })
              }
            };
            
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
          sectionBaselinesRef.current.courseInfo = structuredClone(
            currentData.courseInfo
          );
        }
        if (savedSections?.includes('pricing')) {
          sectionBaselinesRef.current.pricing = structuredClone(
            currentData.pricing
          );
        }
        if (savedSections?.includes('curriculum-and-resources')) {
          sectionBaselinesRef.current.curriculum = structuredClone(
            currentData.curriculum
          );
        }
        if (savedSections?.includes('instructors')) {
          sectionBaselinesRef.current.instructor = structuredClone(
            currentData.instructor
          );
        }

        // Update content baselines
        if (savedSections?.includes('lesson-content')) {
          const changedContent = getChangedLessonContent();
          changedContent.forEach((lesson) => {
            contentBaselinesRef.current.set(lesson.lessonId, {
              body: lesson.body,
              format: lesson.format,
            });
          });
        }
      }

      setIsDirty(false);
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
    onSettled: () => {
      setIsSaving(false);
    },
  });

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
      return { success: true, savedSections: result.savedSections };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save',
      };
    }
  }, [getChangedSections, getChangedLessonContent, form, saveCourseMutation]);

  // Auto-save
  const autoSave = useCallback(async (): Promise<boolean> => {
    const changedSections = getChangedSections();
    const changedContent = getChangedLessonContent();

    if (changedSections.length === 0 && changedContent.length === 0) {
      return true;
    }

    setIsSaving(true);
    try {
      await saveCourseMutation.mutateAsync(form.getValues());
      return true;
    } catch {
      return false;
    }
  }, [getChangedSections, getChangedLessonContent, form, saveCourseMutation]);

  // Initialize baseline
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
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          initialContentBaselines.set(lesson.id, {
            body: lesson.content.body || '',
            format: lesson.content.format || 'html',
          });
        }
      });
    });
    contentBaselinesRef.current = initialContentBaselines;

    setIsDirty(false);
  }, []);

  // Set up change detection
  const setupChangeDetection = useCallback(() => {
    const subscription = form.watch(() => {
      setTimeout(() => checkIsDirty(), 100);
    });
    return subscription.unsubscribe;
  }, [form, checkIsDirty]);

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
