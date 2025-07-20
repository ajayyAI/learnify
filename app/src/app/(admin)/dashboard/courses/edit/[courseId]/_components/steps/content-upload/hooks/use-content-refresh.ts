import { toast } from '@/components/ui/sonner';
import { useAdminCourse } from '@/hooks/course-form';
import type { Chapter, CourseFormData } from '@/hooks/course-form/schema';
import { useCallback, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { safeTransformCourseResponse } from '../../../utils/course-transformation';

interface UseContentRefreshProps {
  courseId: string;
  form: UseFormReturn<CourseFormData>;
  onChaptersUpdate: (chapters: Chapter[]) => void;
}

export function useContentRefresh({
  courseId,
  form,
  onChaptersUpdate,
}: UseContentRefreshProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { refetch: refetchCourse } = useAdminCourse(courseId);

  const refreshContent = useCallback(async () => {
    setIsRefreshing(true);

    try {
      // Fetch latest course data
      const { data: freshCourseData } = await refetchCourse();

      if (!freshCourseData) {
        throw new Error('No course data received');
      }

      // Transform the fresh data
      const transformedData = safeTransformCourseResponse(freshCourseData);

      if (!transformedData) {
        throw new Error('Failed to transform course data');
      }

      // Get current form data
      const currentFormData = form.getValues();

      if (!currentFormData.curriculum?.chapters) {
        throw new Error('No curriculum data found in form');
      }

      // Merge curriculum data - specifically focusing on media asset statuses and processing states
      const mergedChapters = currentFormData.curriculum.chapters.map(
        (currentChapter) => {
          // Find corresponding chapter in fresh data
          const freshChapter = transformedData.curriculum.chapters.find(
            (ch) => ch.id === currentChapter.id
          );

          if (!freshChapter) return currentChapter;

          return {
            ...currentChapter,
            lessons: currentChapter.lessons.map((currentLesson) => {
              // Find corresponding lesson in fresh data
              const freshLesson = freshChapter.lessons.find(
                (l) => l.id === currentLesson.id
              );

              if (!freshLesson) return currentLesson;

              // Merge lesson data, prioritizing fresh media asset status and video playback data
              let mergedContent = currentLesson.content;

              // Handle video content updates with proper type narrowing
              if (
                currentLesson.contentType === 'VIDEO' &&
                freshLesson.content?.contentType === 'VIDEO' &&
                currentLesson.content?.contentType === 'VIDEO'
              ) {
                mergedContent = {
                  ...currentLesson.content,
                  contentType: 'VIDEO' as const,
                  // Update processing status from server
                  processingStatus: freshLesson.content.processingStatus,
                  // Update video playback data if available
                  videoPlaybackData:
                    freshLesson.content.videoPlaybackData ||
                    currentLesson.content.videoPlaybackData,
                  // Keep existing mediaAssetId unless server has a different one
                  mediaAssetId:
                    freshLesson.content.mediaAssetId ||
                    currentLesson.content.mediaAssetId,
                };
              }

              const mergedLesson = {
                ...currentLesson,
                content: mergedContent,
                // Update resources with fresh asset statuses
                resources: currentLesson.resources.map((currentResource) => {
                  const freshResource = freshLesson.resources.find(
                    (r) => r.id === currentResource.id
                  );

                  if (!freshResource) return currentResource;

                  return {
                    ...currentResource,
                    // Update asset information if available
                    asset: freshResource.asset || currentResource.asset,
                    assetId: freshResource.assetId || currentResource.assetId,
                  };
                }),
              };

              return mergedLesson;
            }),
          };
        }
      );

      // Update form with merged data
      form.setValue('curriculum.chapters', mergedChapters, {
        shouldDirty: false, // Don't mark as dirty since this is fresh server data
        shouldValidate: false,
      });

      // Update local state
      onChaptersUpdate(mergedChapters);

      toast.success('Content status refreshed');
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: Error logging for debugging
      console.error('Failed to refresh content:', error);
      toast.error('Failed to refresh content status');
    } finally {
      setIsRefreshing(false);
    }
  }, [form, onChaptersUpdate, refetchCourse]);

  // Quick refresh for video processing status only
  const refreshVideoStatus = useCallback(
    async (lessonId: string) => {
      setIsRefreshing(true);

      try {
        const { data: freshCourseData } = await refetchCourse();

        if (!freshCourseData) {
          throw new Error('No course data received');
        }

        const transformedData = safeTransformCourseResponse(freshCourseData);

        if (!transformedData) {
          throw new Error('Failed to transform course data');
        }

        // Find the specific lesson and update only its video status
        const currentFormData = form.getValues();

        if (!currentFormData.curriculum?.chapters) {
          throw new Error('No curriculum data found in form');
        }

        let lessonFound = false;
        const updatedChapters = currentFormData.curriculum.chapters.map(
          (chapter) => {
            const freshChapter = transformedData.curriculum.chapters.find(
              (ch) => ch.id === chapter.id
            );

            if (!freshChapter) return chapter;

            return {
              ...chapter,
              lessons: chapter.lessons.map((lesson) => {
                if (lesson.id !== lessonId) return lesson;

                const freshLesson = freshChapter.lessons.find(
                  (l) => l.id === lessonId
                );

                if (!freshLesson) return lesson;

                lessonFound = true;

                // Update only video content status with proper type narrowing
                if (
                  lesson.contentType === 'VIDEO' &&
                  freshLesson.content?.contentType === 'VIDEO' &&
                  lesson.content?.contentType === 'VIDEO'
                ) {
                  return {
                    ...lesson,
                    content: {
                      ...lesson.content,
                      contentType: 'VIDEO' as const,
                      processingStatus: freshLesson.content.processingStatus,
                      videoPlaybackData:
                        freshLesson.content.videoPlaybackData ||
                        lesson.content.videoPlaybackData,
                    },
                  };
                }

                return lesson;
              }),
            };
          }
        );

        if (!lessonFound) {
          throw new Error('Lesson not found');
        }

        // Update form with merged data
        form.setValue('curriculum.chapters', updatedChapters, {
          shouldDirty: false,
          shouldValidate: false,
        });

        // Update local state
        onChaptersUpdate(updatedChapters);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: Error logging for debugging
        console.error('Failed to refresh video status:', error);
        // Don't show error toast for individual lesson refresh failures
      } finally {
        setIsRefreshing(false);
      }
    },
    [form, onChaptersUpdate, refetchCourse]
  );

  return {
    refreshContent,
    refreshVideoStatus,
    isRefreshing,
  };
}
