import { Logger } from '@nestjs/common';

interface CourseResponse {
  promoVideo?: { status?: string };
  chapters?: Array<{
    lessons?: Array<{
      id: string;
      contentType: string;
      mediaAsset?: { status?: string };
      videoPlaybackData?: unknown;
      resources?: Array<{
        id: string;
        resourceType: string;
        asset?: { status?: string };
      }>;
    }>;
  }>;
}

/**
 * Validates course response structure for consistency
 * Helps catch any missing fields that could cause client-side issues
 */
const logger = new Logger('CourseResponseValidator');

/**
 * Validates that a course response has all required fields for client consistency
 */
export function validateCourseResponse(
  courseResponse: CourseResponse,
): boolean {
  return (
    validateBasicStructure(courseResponse) &&
    validatePromoVideo(courseResponse) &&
    validateChaptersAndLessons(courseResponse)
  );
}

function validateBasicStructure(courseResponse: CourseResponse): boolean {
  if (!courseResponse || typeof courseResponse !== 'object') {
    logger.warn('Course response is not an object');
    return false;
  }
  return true;
}

function validatePromoVideo(courseResponse: CourseResponse): boolean {
  if (courseResponse.promoVideo && !courseResponse.promoVideo.status) {
    logger.warn('Promo video missing status field');
    return false;
  }
  return true;
}

function validateChaptersAndLessons(courseResponse: CourseResponse): boolean {
  try {
    if (!courseResponse.chapters || !Array.isArray(courseResponse.chapters)) {
      return true;
    }

    for (const chapter of courseResponse.chapters) {
      if (!chapter.lessons || !Array.isArray(chapter.lessons)) {
        continue;
      }

      for (const lesson of chapter.lessons) {
        if (!validateVideoLesson(lesson) || !validateLessonResources(lesson)) {
          return false;
        }
      }
    }
    return true;
  } catch (error) {
    logger.error('Error validating course response:', error);
    return false;
  }
}

function validateVideoLesson(
  lesson: CourseResponse['chapters'][0]['lessons'][0],
): boolean {
  if (lesson.contentType !== 'VIDEO') {
    return true;
  }

  if (lesson.mediaAsset && !lesson.mediaAsset.status) {
    logger.warn(`Video lesson ${lesson.id} media asset missing status field`);
    return false;
  }

  if (!('videoPlaybackData' in lesson)) {
    logger.warn(`Video lesson ${lesson.id} missing videoPlaybackData field`);
    return false;
  }

  return true;
}

function validateLessonResources(
  lesson: CourseResponse['chapters'][0]['lessons'][0],
): boolean {
  if (!lesson.resources || !Array.isArray(lesson.resources)) {
    return true;
  }

  for (const resource of lesson.resources) {
    if (
      resource.asset &&
      resource.resourceType === 'INTERNAL' &&
      !resource.asset.status
    ) {
      logger.warn(`Resource ${resource.id} asset missing status field`);
      return false;
    }
  }
  return true;
}

/**
 * Logs validation warnings for debugging
 */
export function logValidationWarnings(
  courseResponse: CourseResponse,
  context: string,
): void {
  if (!validateCourseResponse(courseResponse)) {
    logger.warn(
      `Course response validation failed in ${context}. This may cause client-side inconsistencies.`,
    );
  }
}
