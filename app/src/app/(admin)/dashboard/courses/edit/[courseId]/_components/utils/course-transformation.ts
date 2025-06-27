import type { CourseFormData } from '@/hooks/course-form/schema';
import type { CourseResponse } from '@/types';

/**
 * Transforms server course response to client form data format
 * This handles the mapping between API response structure and form schema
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
      category: courseResponse.category.id,
      tags: [], // Tags not included in current response - will be empty for now
      learningObjectives:
        courseResponse.learningObjectives.length > 0
          ? courseResponse.learningObjectives
          : ['', '', ''], // Ensure minimum 3 for form validation
      prerequisites: courseResponse.prerequisites || [],
      thumbnail: undefined,
      promoVideo: undefined,
    },
    pricing: {
      basePrice: courseResponse.price,
      currency: 'INR', // Default currency - could be extracted from response in future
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
        Math.ceil(courseResponse.statistics.durationSeconds / 3600) || 1,
      durationUnit: 'hours' as const,
    },
    curriculum: {
      chapters: courseResponse.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        description: chapter.description || '',
        order: chapter.displayOrder,
        lessons: chapter.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description || '',
          contentType: lesson.contentType,
          duration: lesson.durationFormatted,
          isFreePreview: lesson.isFreePreview,
          order: lesson.displayOrder,
          content: undefined,
          resources: lesson.resources.map((resource) => ({
            id: resource.id,
            type: resource.resourceType,
            title: resource.title,
            assetId: resource.assetId,
            externalUrl: resource.externalUrl,
          })),
        })),
      })),
    },
    instructor: {
      instructors: courseResponse.instructors.map((instructor) => ({
        instructorId: instructor.instructorId,
        status: instructor.status,
        acceptedAt: instructor.acceptedAt,
        isFeatured: instructor.isFeatured,
        displayOrder: instructor.displayOrder,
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
 * Validates that the transformed data matches the form schema expectations
 */
export function validateTransformedData(data: CourseFormData): boolean {
  try {
    // Basic validation checks
    return (
      data.courseInfo.title.length > 0 &&
      data.courseInfo.slug.length > 0 &&
      data.curriculum.chapters.length >= 0 &&
      data.instructor.instructors.length >= 0 &&
      typeof data.pricing.basePrice === 'number'
    );
  } catch (error) {
    console.error('Data validation failed:', error);
    return false;
  }
}

/**
 * Safely transforms course response with error handling
 */
export function safeTransformCourseResponse(
  courseResponse: CourseResponse | null | undefined
): CourseFormData | null {
  if (!courseResponse) {
    return null;
  }

  try {
    const transformed = transformCourseResponseToFormData(courseResponse);

    if (validateTransformedData(transformed)) {
      return transformed;
    } else {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Transformed data failed validation');
      return null;
    }
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Course transformation failed:', error);
    return null;
  }
}
