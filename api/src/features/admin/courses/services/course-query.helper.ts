import { Prisma } from '@prisma/client';

/**
 * Standardized course query include for consistent responses across all course endpoints
 * This ensures all course-related API responses have the same structure and field presence
 */
export function getStandardCourseInclude(): Prisma.CourseInclude {
  return {
    category: true,
    creator: {
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        bio: true,
        headline: true,
      },
    },
    thumbnail: {
      select: {
        id: true,
        fileName: true,
        mimeType: true,
        objectKey: true,
        muxPlaybackId: true,
      },
    },
    promoVideo: {
      select: {
        id: true,
        fileName: true,
        mimeType: true,
        objectKey: true,
        muxPlaybackId: true,
        duration: true,
        status: true,
      },
    },
    chapters: {
      include: {
        lessons: {
          select: {
            id: true,
            title: true,
            description: true,
            contentType: true,
            displayOrder: true,
            isFreePreview: true,
            status: true,
            durationSeconds: true,
            content: true,
            createdAt: true,
            updatedAt: true,
            publishedAt: true,
            mediaAsset: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                muxPlaybackId: true,
                duration: true,
                status: true,
              },
            },
            resources: {
              include: {
                asset: {
                  select: {
                    id: true,
                    fileName: true,
                    mimeType: true,
                    objectKey: true,
                    status: true,
                  },
                },
              },
            },
            _count: {
              select: {
                progress: {
                  where: {
                    isCompleted: true,
                  },
                },
              },
            },
          },
          orderBy: {
            displayOrder: 'asc',
          },
        },
      },
      orderBy: {
        displayOrder: 'asc',
      },
    },
    instructors: {
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
            headline: true,
            website: true,
            socialLinks: true,
          },
        },
      },
      orderBy: {
        displayOrder: 'asc',
      },
    },
  };
}
