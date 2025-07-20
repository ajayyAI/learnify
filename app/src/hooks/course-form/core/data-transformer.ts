import type { CurriculumUpdateData } from '@/services/course-admin-service';
import type { CourseFormData } from '../schema';

/**
 * Data transformation utilities for course form
 */
export class DataTransformer {
  /**
   * Transform curriculum data for API calls
   */
  static transformCurriculum(
    curriculum: CourseFormData['curriculum']
  ): CurriculumUpdateData {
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
  }

  /**
   * Merge curriculum data using the existing transformation logic
   * This leverages the existing course transformation utilities
   */
  static mergeCurriculumData(
    transformedData: CourseFormData,
    currentData: CourseFormData
  ): CourseFormData {
    // For curriculum saves, preserve current video content that's already processed
    return {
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
              const currentLesson = currentChapter.lessons.find(
                (l) =>
                  l.id === newLesson.id ||
                  (l.title === newLesson.title &&
                    l.contentType === newLesson.contentType)
              );

              if (!currentLesson) return newLesson;

              // For video lessons, preserve processed content
              if (
                newLesson.contentType === 'VIDEO' &&
                currentLesson.contentType === 'VIDEO'
              ) {
                const currentVideoContent =
                  currentLesson.content?.contentType === 'VIDEO'
                    ? currentLesson.content
                    : null;
                const newVideoContent =
                  newLesson.content?.contentType === 'VIDEO'
                    ? newLesson.content
                    : null;

                if (currentVideoContent && newVideoContent) {
                  // Preserve current content if it's more complete
                  const shouldPreserveCurrent =
                    (currentVideoContent.processingStatus === 'READY' &&
                      newVideoContent.processingStatus !== 'READY') ||
                    (currentVideoContent.videoPlaybackData?.playbackId &&
                      !newVideoContent.videoPlaybackData?.playbackId);

                  if (shouldPreserveCurrent) {
                    return {
                      ...newLesson,
                      content: {
                        ...currentVideoContent,
                        mediaAssetId:
                          newVideoContent.mediaAssetId ||
                          currentVideoContent.mediaAssetId,
                      },
                    };
                  }
                }

                // If only current has content, preserve it
                if (currentVideoContent && !newVideoContent) {
                  return {
                    ...newLesson,
                    content: currentVideoContent,
                  };
                }
              }

              return newLesson;
            }),
          };
        }),
      },
    };
  }
}
