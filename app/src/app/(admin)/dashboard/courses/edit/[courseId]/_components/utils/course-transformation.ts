import type { CourseFormData } from '@/hooks/course-form/schema';
import type { CourseResponse } from '@/types/course-form';

/**
 * Transformation from server course response to client form data format
 *
 * Server-side standardization ensures:
 * - All asset references include consistent status fields
 * - Video lessons always include videoPlaybackData field (even if undefined)
 * - Resource assets always include status information
 * - No complex fallback logic needed on client side
 */
export function transformCourseResponseToFormData(
  courseResponse: CourseResponse
): CourseFormData {
  return {
    courseInfo: {
      title: courseResponse.title,
      slug: courseResponse.slug,
      subtitle: courseResponse.subtitle || '',
      description: courseResponse.description || '',
      level: courseResponse.level,
      language: courseResponse.language,
      category: courseResponse.category?.id || '',
      tags: [],
      learningObjectives:
        courseResponse.learningObjectives?.length > 0
          ? courseResponse.learningObjectives
          : ['', '', ''],
      prerequisites: courseResponse.prerequisites || [],
      thumbnail: courseResponse.thumbnail?.url || null,
      promoVideo: courseResponse.promoVideo
        ? {
            id: courseResponse.promoVideo.id,
            url: courseResponse.promoVideo.url,
            muxPlaybackId: courseResponse.promoVideo.muxPlaybackId,
            // Server now always provides status field consistently
            status: courseResponse.promoVideo.status || 'PENDING',
          }
        : null,
    },
    pricing: {
      basePrice: courseResponse.price,
      currency: 'INR',
      isFree: courseResponse.isFree,
      hasSalePrice: courseResponse.hasSalePrice,
      salePrice: courseResponse.salePrice,
      saleEndDate: courseResponse.salePriceEndDate
        ? new Date(courseResponse.salePriceEndDate).toISOString().split('T')[0]
        : undefined,
      saleEndTime: courseResponse.salePriceEndDate
        ? new Date(courseResponse.salePriceEndDate).toTimeString().slice(0, 5)
        : undefined,
      estimatedDuration:
        Math.ceil((courseResponse.statistics?.durationSeconds || 0) / 3600) ||
        1,
      durationUnit: 'hours' as const,
    },
    curriculum: {
      chapters: courseResponse.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        description: chapter.description || '',
        order: chapter.displayOrder,
        // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
        lessons: chapter.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description || '',
          contentType: lesson.contentType,
          duration:
            lesson.durationFormatted ||
            (lesson.contentType === 'VIDEO' ? '0m' : undefined),
          isFreePreview: lesson.isFreePreview,
          order: lesson.displayOrder,
          status: lesson.status,
          content:
            lesson.contentType === 'VIDEO'
              ? {
                  contentType: 'VIDEO',
                  mediaAssetId: lesson.mediaAsset?.id,
                  // Server now always provides status field consistently
                  processingStatus: lesson.mediaAsset?.status || 'PENDING',
                  videoPlaybackData: lesson.videoPlaybackData,
                }
              : lesson.contentType === 'DOCUMENT'
                ? {
                    contentType: 'DOCUMENT',
                    body:
                      lesson.content?.contentType === 'DOCUMENT'
                        ? (lesson.content.body ?? '')
                        : '',
                    format:
                      lesson.content?.contentType === 'DOCUMENT'
                        ? (lesson.content.format ?? 'html')
                        : 'html',
                  }
                : undefined,
          resources: lesson.resources.map((resource) => ({
            id: resource.id,
            type: resource.resourceType,
            title: resource.title,
            assetId: resource.assetId,
            externalUrl: resource.externalUrl,
            asset: resource.asset
              ? {
                  id: resource.asset.id,
                  fileName: resource.asset.fileName || '',
                  mimeType: resource.asset.mimeType || '',
                  objectKey:
                    (resource.asset as { objectKey?: string }).objectKey || '',
                  // Server now always provides status field consistently
                  status:
                    ((resource.asset as { status?: string }).status as
                      | 'PENDING'
                      | 'PROCESSING'
                      | 'READY'
                      | 'FAILED') || 'PENDING',
                }
              : undefined,
          })),
          _count: lesson._count,
        })),
      })),
    },
    instructor: {
      instructors: courseResponse.instructors.map((instructor) => ({
        instructorId: instructor.instructorId,
        status: instructor.status,
        role: instructor.role,
        acceptedAt: instructor.acceptedAt,
        isFeatured: instructor.isFeatured || false,
        canEdit: instructor.canEdit || false,
        canManageQA: instructor.canManageQA || false,
        displayOrder: instructor.displayOrder || 0,
        instructor: {
          id: instructor.instructor.id,
          name: instructor.instructor.name,
          email: instructor.instructor.email,
          image: instructor.instructor.image,
          bio: instructor.instructor.bio,
          headline: instructor.instructor.headline,
          socialLinks: instructor.instructor.socialLinks || {},
          website: instructor.instructor.website,
        },
      })),
    },
    publish: {
      publishDate: courseResponse.publishedAt
        ? new Date(courseResponse.publishedAt).toISOString().split('T')[0]
        : undefined,
      publishTime: courseResponse.publishedAt
        ? new Date(courseResponse.publishedAt).toTimeString().slice(0, 5)
        : undefined,
      schedulePublish: false,
      publishStatus:
        courseResponse.status === 'PUBLISHED'
          ? ('published' as const)
          : ('draft' as const),
    },
  };
}

/**
 * Safe transformation with basic error handling
 */
export function safeTransformCourseResponse(
  courseResponse: CourseResponse | null | undefined
): CourseFormData | null {
  if (!courseResponse) {
    return null;
  }

  try {
    return transformCourseResponseToFormData(courseResponse);
  } catch (_error) {
    return null;
  }
}
