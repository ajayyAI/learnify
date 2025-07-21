import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

import { FullCourse } from '../course.types';
import { CourseTransformationService } from './course-transformation.service';

@Injectable()
export class CourseDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transformationService: CourseTransformationService,
  ) {}
  /**
   * Finds a single course by ID with full details
   */
  async findCourseById(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        deletedAt: null,
      },
      include: {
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
      },
    });

    if (!course) {
      throw new Error('Course not found');
    }

    return await this.transformationService.transformCourseToResponse(
      course as FullCourse,
    );
  }
}
