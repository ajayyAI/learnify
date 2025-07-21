import type { CurriculumUpdateData } from '@/services/course-admin-service';
import type { CourseFormData } from '../schema';

/**
 * Transform curriculum data for API calls
 */
export function transformCurriculum(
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
              return Boolean(resource.externalUrl?.trim());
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
 * Smart merge function that preserves existing asset data when not being updated
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
export function mergeFormData(
  transformedData: CourseFormData,
  currentData: CourseFormData,
  savedSections: string[]
): CourseFormData {
  const merged = { ...transformedData };

  // If course-info was saved, we need to be careful about preserving asset data
  if (savedSections.includes('course-info')) {
    const currentPromoVideo = currentData.courseInfo.promoVideo;
    const newPromoVideo = transformedData.courseInfo.promoVideo;

    // Preserve current promo video data if it's more complete or has better status
    if (currentPromoVideo && newPromoVideo) {
      // Both exist - merge intelligently
      if (
        typeof currentPromoVideo === 'object' &&
        typeof newPromoVideo === 'object' &&
        'status' in currentPromoVideo &&
        'status' in newPromoVideo
      ) {
        // If current has READY status and new doesn't, or if current has better data, preserve current
        const shouldPreserveCurrent =
          (currentPromoVideo.status === 'READY' &&
            newPromoVideo.status !== 'READY') ||
          (currentPromoVideo.muxPlaybackId && !newPromoVideo.muxPlaybackId) ||
          (!newPromoVideo.status && currentPromoVideo.status);

        if (shouldPreserveCurrent) {
          merged.courseInfo.promoVideo = {
            ...newPromoVideo, // Use new data as base (in case ID changed)
            status: currentPromoVideo.status, // Preserve status
            muxPlaybackId:
              currentPromoVideo.muxPlaybackId || newPromoVideo.muxPlaybackId, // Preserve playback ID
          };
        }
      }
    } else if (currentPromoVideo && !newPromoVideo) {
      // Current exists but new doesn't - preserve current unless it was explicitly deleted
      merged.courseInfo.promoVideo = currentPromoVideo;
    }

    // Handle thumbnail preservation for pending uploads
    const currentThumbnail = currentData.courseInfo.thumbnail;
    const newThumbnail = transformedData.courseInfo.thumbnail;

    // If current thumbnail is a File (pending upload) and new is null/string, preserve current
    if (currentThumbnail instanceof File && !newThumbnail) {
      merged.courseInfo.thumbnail = currentThumbnail;
    }

    merged.curriculum = mergeCurriculumDataInternal(
      transformedData.curriculum,
      currentData.curriculum
    );
  }

  return merged;
}

/**
 * Internal helper function to merge curriculum data intelligently
 * This is the same logic as mergeCurriculumData but extracted for reuse
 */
function mergeCurriculumDataInternal(
  newCurriculum: CourseFormData['curriculum'],
  currentCurriculum: CourseFormData['curriculum']
): CourseFormData['curriculum'] {
  return {
    ...newCurriculum,
    chapters: newCurriculum.chapters.map((newChapter) => {
      const currentChapter = currentCurriculum.chapters.find(
        (ch) => ch.id === newChapter.id || ch.title === newChapter.title
      );

      if (!currentChapter) return newChapter;

      return {
        ...newChapter,
        // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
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
  };
}

/**
 * Merge curriculum data using the existing transformation logic
 * This leverages the existing course transformation utilities
 */
export function mergeCurriculumData(
  transformedData: CourseFormData,
  currentData: CourseFormData
): CourseFormData {
  // For curriculum saves, preserve current video content that's already processed
  return {
    ...transformedData,
    curriculum: mergeCurriculumDataInternal(
      transformedData.curriculum,
      currentData.curriculum
    ),
  };
}
