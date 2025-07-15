import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PublishStatus } from '@prisma/client';
import { FullCourse } from '../course.types';
import { CourseInfoUpdateDto, CoursePricingUpdateDto } from '../dto';
import { CourseTransformationService } from './course-transformation.service';

@Injectable()
export class CourseUpdateService {
  private readonly logger = new Logger(CourseUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transformationService: CourseTransformationService,
  ) {}

  /**
   * Update course basic information
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async updateCourseInfo(courseId: string, data: CourseInfoUpdateDto) {
    this.logger.log(`Updating course info for course: ${courseId}`);

    try {
      // Check if course exists
      const existingCourse = await this.prisma.course.findUnique({
        where: { id: courseId, deletedAt: null },
        select: { id: true, slug: true, status: true },
      });

      if (!existingCourse) {
        throw new NotFoundException('Course not found');
      }

      // Prevent slug updates for published courses
      if (
        existingCourse.status === PublishStatus.PUBLISHED &&
        data.slug &&
        data.slug !== existingCourse.slug
      ) {
        throw new BadRequestException(
          'The URL slug of a published course cannot be changed.',
        );
      }

      // Check slug uniqueness if slug is being updated
      if (data.slug && data.slug !== existingCourse.slug) {
        const slugExists = await this.prisma.course.findFirst({
          where: {
            slug: data.slug,
            id: { not: courseId },
            deletedAt: null,
          },
        });

        if (slugExists) {
          throw new BadRequestException(
            'A course with this slug already exists',
          );
        }
      }

      // Check category exists if being updated
      if (data.categoryId) {
        const categoryExists = await this.prisma.category.findUnique({
          where: { id: data.categoryId },
        });

        if (!categoryExists) {
          throw new BadRequestException('Category not found');
        }
      }

      // Check assets exist if being updated
      if (data.thumbnailId) {
        const thumbnailExists = await this.prisma.asset.findUnique({
          where: { id: data.thumbnailId, deletedAt: null },
        });

        if (!thumbnailExists) {
          throw new BadRequestException('Thumbnail asset not found');
        }
      }

      if (data.promoVideoId) {
        const promoVideoExists = await this.prisma.asset.findUnique({
          where: { id: data.promoVideoId, deletedAt: null },
        });

        if (!promoVideoExists) {
          throw new BadRequestException('Promo video asset not found');
        }
      }

      // Prepare update data
      const updateData: Prisma.CourseUpdateInput = {
        updatedAt: new Date(),
      };

      // Map fields that can be updated directly
      if (data.title !== undefined) updateData.title = data.title.trim();
      if (data.slug !== undefined) updateData.slug = data.slug.trim();
      if (data.subtitle !== undefined)
        updateData.subtitle = data.subtitle.trim();
      if (data.description !== undefined)
        updateData.description = data.description.trim();
      if (data.level !== undefined) updateData.level = data.level;
      if (data.language !== undefined) updateData.language = data.language;
      if (data.learningObjectives !== undefined)
        updateData.learningObjectives = data.learningObjectives;
      if (data.prerequisites !== undefined)
        updateData.prerequisites = data.prerequisites;

      // Handle relations
      if (data.categoryId !== undefined) {
        updateData.category = { connect: { id: data.categoryId } };
      }

      if (data.thumbnailId !== undefined) {
        updateData.thumbnail = data.thumbnailId
          ? { connect: { id: data.thumbnailId } }
          : { disconnect: true };
      }

      if (data.promoVideoId !== undefined) {
        updateData.promoVideo = data.promoVideoId
          ? { connect: { id: data.promoVideoId } }
          : { disconnect: true };
      }

      // Update the course
      const updatedCourse = await this.prisma.course.update({
        where: { id: courseId },
        data: updateData,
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
            },
          },
          chapters: {
            include: {
              lessons: {
                include: {
                  mediaAsset: {
                    select: {
                      id: true,
                      fileName: true,
                      mimeType: true,
                      muxPlaybackId: true,
                      duration: true,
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
            where: {
              status: 'ACCEPTED',
            },
            orderBy: {
              displayOrder: 'asc',
            },
          },
        },
      });

      this.logger.log(`Successfully updated course info: ${courseId}`);
      return await this.transformationService.transformCourseToResponse(
        updatedCourse as FullCourse,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update course info: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update course pricing
   */
  async updateCoursePricing(courseId: string, data: CoursePricingUpdateDto) {
    this.logger.log(`Updating course pricing for course: ${courseId}`);

    try {
      // Check if course exists
      const existingCourse = await this.prisma.course.findUnique({
        where: { id: courseId, deletedAt: null },
        select: { id: true },
      });

      if (!existingCourse) {
        throw new NotFoundException('Course not found');
      }

      // Prepare update data
      const updateData: Prisma.CourseUpdateInput = {
        updatedAt: new Date(),
      };

      // Handle price updates
      if (data.price !== undefined) {
        updateData.price = new Prisma.Decimal(data.price);
      }

      // Handle sale price updates (explicit null handling for clearing)
      if (data.salePrice !== undefined) {
        updateData.salePrice =
          data.salePrice !== null && data.salePrice > 0
            ? new Prisma.Decimal(data.salePrice)
            : null;
      }

      // Handle sale end date updates (explicit null handling for clearing)
      if (data.salePriceEndDate !== undefined) {
        updateData.salePriceEndDate = data.salePriceEndDate;
      }

      // Update the course
      const updatedCourse = await this.prisma.course.update({
        where: { id: courseId },
        data: updateData,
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
            },
          },
          chapters: {
            include: {
              lessons: {
                include: {
                  mediaAsset: {
                    select: {
                      id: true,
                      fileName: true,
                      mimeType: true,
                      muxPlaybackId: true,
                      duration: true,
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
            where: {
              status: 'ACCEPTED',
            },
            orderBy: {
              displayOrder: 'asc',
            },
          },
        },
      });

      this.logger.log(`Successfully updated course pricing: ${courseId}`);
      return await this.transformationService.transformCourseToResponse(
        updatedCourse as FullCourse,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update course pricing: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
