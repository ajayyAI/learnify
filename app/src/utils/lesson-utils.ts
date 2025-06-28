import type { Lesson } from '@/hooks/course-form/schema';
import { AssetStatus, ContentType, PublishStatus } from '@/types';

type LessonLike = Partial<Lesson> & {
  mediaAsset?: { status?: string };
  _count?: { progress: number };
};

/**
 * Checks if a lesson is in a state where it can be published.
 * @param lesson - The lesson object to check.
 * @returns True if the lesson can be published, false otherwise.
 */
export function canPublishLesson(lesson: LessonLike): boolean {
  if (!lesson || lesson.status === PublishStatus.PUBLISHED) {
    return false;
  }

  if (lesson.contentType === ContentType.VIDEO) {
    // For video lessons, the media asset must be ready.
    if (lesson.content?.contentType === ContentType.VIDEO) {
      return lesson.content.processingStatus === AssetStatus.READY;
    }
    return false;
  }

  if (lesson.contentType === ContentType.DOCUMENT) {
    // For document/article lessons, there must be content.
    if (lesson.content?.contentType === ContentType.DOCUMENT) {
      return !!lesson.content.body && lesson.content.body.trim().length > 0;
    }
    return false;
  }

  // Default to false for unknown content types.
  return false;
}

/**
 * Checks if a lesson can be unpublished.
 * @param lesson - The lesson object to check.
 * @returns True if the lesson can be unpublished, false otherwise.
 */
export function canUnpublishLesson(lesson: LessonLike): boolean {
  if (!lesson || lesson.status !== PublishStatus.PUBLISHED) {
    return false;
  }

  // A lesson cannot be unpublished if students have already completed it.
  const hasCompletions = (lesson._count?.progress ?? 0) > 0;
  return !hasCompletions;
}
