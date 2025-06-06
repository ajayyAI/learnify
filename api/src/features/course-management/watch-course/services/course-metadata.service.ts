import { AppConfigService } from '@/core/config/config.service';
import { ERROR_MESSAGES } from '@/features/assets/constants';
import { getThumbnailUrl } from '@/infrastructure/assets/asset-url.utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ContentType, PublishStatus } from '@prisma/client';
import {
  CourseDetails,
  CourseMetadata,
} from '../interfaces/watching.interface';
import { AccessControlService } from './access-control.service';

/**
 * Service responsible for retrieving course metadata and details
 */
@Injectable()
export class CourseMetadataService {
  private readonly logger = new Logger(CourseMetadataService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
    private readonly accessControlService: AccessControlService,
  ) {}

  /**
   * Get course metadata - lightweight course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Basic course information
   */
  async getCourseMetadata(
    slug: string,
    userId?: string,
  ): Promise<CourseMetadata> {
    // Fetch minimal course data
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        thumbnail: {
          select: {
            id: true,
            objectKey: true,
          },
        },
      },
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.ENTITY_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.ENTITY_NOT_FOUND.replace('%s', slug),
      );
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not found');
    }

    // Process thumbnail URL
    let thumbnailUrl: string | undefined;
    if (course.thumbnail) {
      thumbnailUrl = getThumbnailUrl(course.thumbnail, this.configService);
    }

    // Check user enrollment and access status
    const { accessStatus } =
      await this.accessControlService.determineAccessStatus(course.id, userId);

    return {
      id: course.id,
      title: course.title,
      slug: course.slug,
      status: course.status,
      thumbnailUrl,
      accessStatus,
    };
  }

  /**
   * Get detailed course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Comprehensive course information
   */
  async getCourseDetails(
    slug: string,
    userId?: string,
  ): Promise<CourseDetails> {
    // Fetch detailed course data
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      select: {
        id: true,
        title: true,
        subtitle: true,
        description: true,
        slug: true,
        status: true,
        price: true,
        salePrice: true,
        language: true,
        level: true,
        durationSeconds: true,
        averageRating: true,
        reviewCount: true,
        enrollmentCount: true,
        lastContentUpdateAt: true,
        learningObjectives: true,
        prerequisites: true,
        lessonCount: true,
        salePriceEndDate: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        thumbnail: {
          select: {
            id: true,
            objectKey: true,
          },
        },
        promoVideo: {
          select: {
            id: true,
            muxPlaybackId: true,
          },
        },
        instructors: {
          select: {
            instructor: {
              select: {
                id: true,
                name: true,
                image: true,
                headline: true,
                bio: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.ENTITY_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.ENTITY_NOT_FOUND.replace('%s', slug),
      );
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not found');
    }

    // Process thumbnail URL
    let thumbnailUrl: string | undefined;
    if (course.thumbnail) {
      thumbnailUrl = getThumbnailUrl(course.thumbnail, this.configService);
    }

    const { accessStatus, enrollment } =
      await this.accessControlService.determineAccessStatus(course.id, userId);

    // Get counts directly from the database for better performance
    const [chapterCount, videoLessonData, documentLessonCount] =
      await Promise.all([
        // Count chapters
        this.prisma.courseChapter.count({
          where: { courseId: course.id },
        }),

        // Get video lesson count and total duration in one query
        this.prisma.lesson.aggregate({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.VIDEO,
          },
          _count: true,
          _sum: {
            durationSeconds: true,
          },
        }),

        // Count document lessons
        this.prisma.lesson.count({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.DOCUMENT,
          },
        }),
      ]);

    return {
      id: course.id,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      slug: course.slug,
      status: course.status,
      price: course.price.toString(),
      salePrice: course.salePrice?.toString() || null,
      language: course.language,
      level: course.level,
      durationSeconds: course.durationSeconds,
      averageRating: course.averageRating,
      reviewCount: course.reviewCount,
      enrollmentCount: course.enrollmentCount,
      instructors: course.instructors.map((instructor) => ({
        instructor: {
          id: instructor.instructor.id,
          name: instructor.instructor.name,
          image: instructor.instructor.image,
          bio: instructor.instructor.bio,
          headline: instructor.instructor.headline,
        },
      })),
      lastContentUpdateAt: course.lastContentUpdateAt?.toISOString() || null,
      learningObjectives: course.learningObjectives || [],
      prerequisites: course.prerequisites || [],
      lessonCount: course.lessonCount,
      salePriceEndDate: course.salePriceEndDate?.toISOString() || null,
      category: course.category,
      thumbnailUrl,
      promoVideo: course.promoVideo,
      chapterCount,
      videoLessonCount: videoLessonData._count || 0,
      documentLessonCount,
      totalVideoSeconds: videoLessonData._sum?.durationSeconds || 0,
      accessStatus,
      enrollment: enrollment || undefined,
    };
  }
}
