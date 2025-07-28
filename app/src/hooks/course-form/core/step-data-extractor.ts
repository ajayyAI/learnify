import type { CourseFormData } from '../schema';
import type { StepKey } from './types';

/**
 * Extracts and normalizes step data for comparison and saving
 * Clean, focused data extraction without complex logic
 */

// Helper to normalize text content
const normalizeText = (text: string): string => {
  return text?.trim().replace(/\s+/g, ' ').toLowerCase() || '';
};

// Helper to normalize document content
const normalizeDocumentContent = (content: string): string => {
  if (!content) return '';
  return content
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .replace(/\n\s*/g, '')
    .toLowerCase();
};

// Helper to get asset identifier for comparison
const getAssetId = (asset: unknown): string | null => {
  if (asset instanceof File) return 'PENDING_UPLOAD';
  if (asset === null || asset === undefined) return null;
  if (typeof asset === 'string') return asset;
  if (typeof asset === 'object' && asset !== null && 'id' in asset) {
    return (asset as { id: string }).id;
  }
  return null;
};

/**
 * Extract clean step data for dirty checking
 */
export function extractStepData(stepKey: StepKey, formData: CourseFormData) {
  switch (stepKey) {
    case 'course-info':
      return {
        title: normalizeText(formData.courseInfo.title),
        slug: normalizeText(formData.courseInfo.slug),
        subtitle: normalizeText(formData.courseInfo.subtitle),
        description: normalizeText(formData.courseInfo.description),
        level: formData.courseInfo.level,
        language: formData.courseInfo.language,
        category: formData.courseInfo.category,
        tags: [...(formData.courseInfo.tags || [])].sort(),
        learningObjectives: (formData.courseInfo.learningObjectives || [])
          .map(normalizeText)
          .filter(Boolean),
        prerequisites: (formData.courseInfo.prerequisites || [])
          .map(normalizeText)
          .filter(Boolean),
        thumbnailId: getAssetId(formData.courseInfo.thumbnail),
        promoVideoId: getAssetId(formData.courseInfo.promoVideo),
        promoVideoStatus:
          formData.courseInfo.promoVideo instanceof File
            ? 'PENDING_UPLOAD'
            : typeof formData.courseInfo.promoVideo === 'object' &&
                formData.courseInfo.promoVideo?.status
              ? formData.courseInfo.promoVideo.status
              : null,
      };

    case 'pricing-access':
      return formData.pricing;

    case 'curriculum-structure':
      return {
        chapters: formData.curriculum.chapters.map((chapter) => ({
          id: chapter.id,
          title: normalizeText(chapter.title),
          description: normalizeText(chapter.description),
          order: chapter.order,
          lessons: chapter.lessons.map((lesson) => ({
            id: lesson.id,
            title: normalizeText(lesson.title),
            description: normalizeText(lesson.description),
            contentType: lesson.contentType,
            isFreePreview: lesson.isFreePreview,
            order: lesson.order,
            resources: lesson.resources.map((r) => ({
              id: r.id,
              type: r.type,
              title: normalizeText(r.title),
              assetId: r.assetId,
              externalUrl: normalizeText(r.externalUrl || ''),
            })),
          })),
        })),
      };

    case 'content-upload':
      return {
        chapters: formData.curriculum.chapters.map((chapter) => ({
          id: chapter.id,
          title: normalizeText(chapter.title),
          description: normalizeText(chapter.description),
          order: chapter.order,
          lessons: chapter.lessons.map((lesson) => ({
            id: lesson.id,
            title: normalizeText(lesson.title),
            description: normalizeText(lesson.description),
            contentType: lesson.contentType,
            isFreePreview: lesson.isFreePreview,
            order: lesson.order,
            documentBody:
              lesson.content?.contentType === 'DOCUMENT'
                ? normalizeDocumentContent(lesson.content.body || '')
                : undefined,
            documentWordCount:
              lesson.content?.contentType === 'DOCUMENT'
                ? lesson.content.wordCount
                : undefined,
            documentEstimatedReadTime:
              lesson.content?.contentType === 'DOCUMENT'
                ? lesson.content.estimatedReadTime
                : undefined,
            resources: lesson.resources.map((r) => ({
              id: r.id,
              type: r.type,
              title: normalizeText(r.title),
              assetId: r.assetId,
              externalUrl: normalizeText(r.externalUrl || ''),
            })),
          })),
        })),
      };

    case 'instructor-details':
      return formData.instructor;

    case 'final-review':
      return formData.publish;

    default:
      return {};
  }
}

/**
 * Extract raw step data for API calls
 */
export function extractRawStepData(stepKey: StepKey, formData: CourseFormData) {
  switch (stepKey) {
    case 'course-info':
      return formData.courseInfo;
    case 'pricing-access':
      return formData.pricing;
    case 'curriculum-structure':
    case 'content-upload':
      return formData.curriculum;
    case 'instructor-details':
      return formData.instructor;
    case 'final-review':
      return formData.publish;
    default:
      return {};
  }
}
