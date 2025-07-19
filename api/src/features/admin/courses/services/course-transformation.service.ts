import { AssetService } from '@/features/assets/services/asset.service';
import { VideoPlaybackData } from '@/features/mux/types';
import { Injectable } from '@nestjs/common';
import {
  Asset,
  AssetStatus,
  Category,
  Course,
  CourseChapter,
  InstructorRole,
  InstructorStatus,
  Lesson,
  LessonResource,
  User,
} from '@prisma/client';
import { FullCourse, PriceBag } from '../course.types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';

@Injectable()
export class CourseTransformationService {
  constructor(private readonly assetService: AssetService, private readonly prisma: PrismaService) {}
  /**
   * Transforms a database course entity to full API response format
   */
  async transformCourseToResponse(course: FullCourse) {
    // Pre-fetch video playback data for all ready video lessons
    const videoPlaybackData =
      await this.fetchVideoPlaybackDataForCourse(course);
    return {
      // Basic info
      id: course.id,
      title: course.title,
      slug: course.slug,
      subtitle: course.subtitle || undefined,
      description: course.description || undefined,
      level: course.level,
      language: course.language,
      status: course.status,

      // Pricing
      price: Number(course.price) || 0,
      salePrice: course.salePrice ? Number(course.salePrice) : undefined,
      salePriceEndDate: course.salePriceEndDate?.toISOString(),

      // Computed pricing fields
      isFree: !course.price || Number(course.price) === 0,
      effectivePrice: this.calculateEffectivePrice(course),
      formattedPrice: this.formatPrice(course),
      hasSalePrice: !!course.salePrice && this.isSaleActive(course),

      // Learning content
      learningObjectives: Array.isArray(course.learningObjectives)
        ? (course.learningObjectives as string[])
        : [],
      prerequisites: Array.isArray(course.prerequisites)
        ? (course.prerequisites as string[])
        : [],

      // Assets (URLs handled by asset service)
      thumbnail: course.thumbnail
        ? this.transformAssetReference(course.thumbnail)
        : undefined,
      promoVideo: course.promoVideo
        ? this.transformVideoAssetReference({
            ...course.promoVideo,
            objectKey: course.promoVideo.objectKey || '', // Provide default or handle missing field
          })
        : undefined,

      // Relations
      category: this.transformCategoryReference(course.category),
      creator: this.transformCreatorReference(course.creator),
      instructors: course.instructors
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((ci) => this.transformInstructorReference(ci)),
      chapters: course.chapters
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((chapter) =>
          this.transformChapterResponse(chapter, videoPlaybackData),
        ),

      // Statistics
      statistics: this.calculateCourseStatistics(course),

      // Metadata
      createdAt: course.createdAt.toISOString(),
      updatedAt: course.updatedAt.toISOString(),
      publishedAt: course.publishedAt?.toISOString(),
      lastContentUpdateAt: course.lastContentUpdateAt?.toISOString(),
    };
  }

  // =================== PRIVATE TRANSFORMATION METHODS ===================

  /**
   * Pre-fetches video playback data for all ready video lessons in the course
   */
  private async fetchVideoPlaybackDataForCourse(
    course: FullCourse,
  ): Promise<Map<string, VideoPlaybackData>> {
    const videoPlaybackData = new Map<string, VideoPlaybackData>();

    // Collect all lesson IDs that have ready video content
    const readyVideoLessonIds: string[] = [];

    for (const chapter of course.chapters) {
      for (const lesson of chapter.lessons) {
        if (
          lesson.contentType === 'VIDEO' &&
          lesson.mediaAsset?.status === 'READY' &&
          lesson.mediaAsset?.muxPlaybackId
        ) {
          readyVideoLessonIds.push(lesson.id);
        }
      }
    }

    // Fetch video playback data for all ready video lessons
    const playbackDataPromises = readyVideoLessonIds.map(async (lessonId) => {
      try {
        const playbackData =
          await this.assetService.getLessonVideoData(lessonId);
        if (playbackData) {
          videoPlaybackData.set(lessonId, playbackData);
        }
      } catch (error) {
        // Log error but don't fail the entire transformation
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error(
          `Failed to fetch video data for lesson ${lessonId}:`,
          error,
        );
      }
    });

    await Promise.all(playbackDataPromises);

    return videoPlaybackData;
  }

  /**
   * Transforms chapter with lessons
   */
  private transformChapterResponse(
    chapter: CourseChapter & {
      lessons: (Lesson & {
        resources: (LessonResource & {
          asset?: {
            id: string;
            fileName: string;
            mimeType: string;
            objectKey: string;
            status: string;
          } | null;
        })[];
        mediaAsset?: {
          id: string;
          fileName: string;
          mimeType: string;
          muxPlaybackId: string | null;
          duration: number | null;
        } | null;
      })[];
    },
    videoPlaybackData: Map<string, VideoPlaybackData>,
  ) {
    const sortedLessons = chapter.lessons.sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const totalDuration = sortedLessons.reduce(
      (sum, lesson) => sum + (lesson.durationSeconds || 0),
      0,
    );
    const transformedLessons = sortedLessons.map((lesson) =>
      this.transformLessonResponse(lesson, videoPlaybackData),
    );

    return {
      id: chapter.id,
      title: chapter.title,
      description: chapter.description || undefined,
      displayOrder: chapter.displayOrder,
      lessonCount: transformedLessons.length,
      totalDuration,
      totalDurationFormatted: this.formatDuration(totalDuration),
      lessons: transformedLessons,
      createdAt: chapter.createdAt.toISOString(),
      updatedAt: chapter.updatedAt.toISOString(),
    };
  }

  /**
   * Transforms lesson with content and resources
   */
  private transformLessonResponse(
    lesson: Lesson & {
      resources: (LessonResource & {
        asset?: {
          id: string;
          fileName: string;
          mimeType: string;
          objectKey: string;
          status: string;
        } | null;
      })[];
      mediaAsset?: {
        id: string;
        fileName: string;
        mimeType: string;
        muxPlaybackId: string | null;
        duration: number | null;
      } | null;
    },
    videoPlaybackData: Map<string, VideoPlaybackData>,
  ) {
    const baseLesson = {
      id: lesson.id,
      title: lesson.title,
      description: lesson.description || undefined,
      contentType: lesson.contentType as 'VIDEO' | 'DOCUMENT',
      displayOrder: lesson.displayOrder,
      isFreePreview: lesson.isFreePreview,
      status: lesson.status,
      content: lesson.content
        ? this.parseLessonContent(lesson.content)
        : undefined,
      durationFormatted: lesson.durationSeconds
        ? this.formatDuration(lesson.durationSeconds)
        : undefined,
      mediaAsset: lesson.mediaAsset
        ? this.transformVideoAssetReference(
            lesson.mediaAsset as Asset & {
              muxPlaybackId: string | null;
              duration: number | null;
            },
          )
        : undefined,
      resources: lesson.resources.map((resource) =>
        this.transformLessonResourceResponse(resource),
      ),
      createdAt: lesson.createdAt.toISOString(),
      updatedAt: lesson.updatedAt.toISOString(),
      publishedAt: lesson.publishedAt?.toISOString(),
    };

    // Construct final lesson response with optional playback data
    const playbackData = videoPlaybackData.get(lesson.id);

    const lessonResponse = {
      ...baseLesson,
      ...(playbackData && {
        videoPlaybackData: {
          playbackId: playbackData.playbackId,
          streamingUrl: playbackData.streamingUrl,
          hlsUrl: playbackData.hlsUrl,
          thumbnailUrl: playbackData.thumbnailUrl,
          tokens: playbackData.tokens,
        },
      }),
    };

    return lessonResponse;
  }

  /**
   * Transforms lesson resource
   */
  private transformLessonResourceResponse(
    resource: LessonResource & {
      asset?: {
        id: string;
        fileName: string;
        mimeType: string;
        objectKey: string;
        status: string;
      } | null;
    },
  ) {
    return {
      id: resource.id,
      resourceType: resource.resourceType as 'INTERNAL' | 'EXTERNAL',
      title: resource.title,
      assetId: resource.assetId || undefined,
      externalUrl: resource.externalUrl || undefined,
      asset: resource.asset
        ? {
            ...this.transformAssetReference(resource.asset),
            status: resource.asset.status,
          }
        : undefined,
    };
  }

  /**
   * Updates course resources for multiple lessons
   */
  async updateCourseResources(
    courseId: string,
    resources: Array<{
      lessonId: string;
      id?: string;
      type: 'INTERNAL' | 'EXTERNAL';
      title: string;
      assetId?: string;
      externalUrl?: string;
    }>
  ) {
    // Verify course exists
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    });

    if (!course) {
      throw new Error('Course not found');
    }

    // Group resources by lesson ID
    const resourcesByLesson = new Map<string, Array<{
      id?: string;
      type: 'INTERNAL' | 'EXTERNAL';
      title: string;
      assetId?: string;
      externalUrl?: string;
    }>>();

    resources.forEach(resource => {
      if (!resourcesByLesson.has(resource.lessonId)) {
        resourcesByLesson.set(resource.lessonId, []);
      }
      resourcesByLesson.get(resource.lessonId)!.push({
        id: resource.id,
        type: resource.type,
        title: resource.title,
        assetId: resource.assetId,
        externalUrl: resource.externalUrl,
      });
    });

    // Update resources in a transaction
    await this.prisma.$transaction(async (tx) => {
      for (const [lessonId, lessonResources] of resourcesByLesson) {
        // Get existing resources for this lesson
        const existingResources = await tx.lessonResource.findMany({
          where: { lessonId },
          select: { id: true },
        });

        // Delete existing resources
        await tx.lessonResource.deleteMany({
          where: { lessonId },
        });

        // Create new resources
        for (const resource of lessonResources) {
          await tx.lessonResource.create({
            data: {
              lessonId,
              title: resource.title,
              resourceType: resource.type,
              assetId: resource.assetId || null,
              externalUrl: resource.externalUrl || null,
            },
          });
        }
      }
    });

    return { success: true };
  }

  /**
   * Transforms instructor reference
   */
  private transformInstructorReference(courseInstructor: {
    instructorId: string;
    role: InstructorRole;
    status: InstructorStatus;
    acceptedAt: Date | null;
    isFeatured: boolean;
    canEdit: boolean;
    canManageQA: boolean;
    displayOrder: number;
    instructor: User;
  }) {
    return {
      instructorId: courseInstructor.instructorId,
      role: courseInstructor.role,
      status: courseInstructor.status,
      isFeatured: courseInstructor.isFeatured,
      canEdit: courseInstructor.canEdit,
      canManageQA: courseInstructor.canManageQA,
      displayOrder: courseInstructor.displayOrder,
      acceptedAt: courseInstructor.acceptedAt?.toISOString(),
      instructor: {
        id: courseInstructor.instructor.id,
        name: courseInstructor.instructor.name,
        email: courseInstructor.instructor.email,
        image: courseInstructor.instructor.image || undefined,
        bio: courseInstructor.instructor.bio || undefined,
        headline: courseInstructor.instructor.headline || undefined,
        website: courseInstructor.instructor.website || undefined,
        socialLinks: courseInstructor.instructor.socialLinks
          ? (courseInstructor.instructor.socialLinks as Record<string, string>)
          : undefined,
      },
    };
  }

  /**
   * Transforms category reference
   */
  private transformCategoryReference(category: Category) {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description || undefined,
    };
  }

  /**
   * Transforms creator reference
   */
  private transformCreatorReference(creator: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    bio: string | null;
    headline: string | null;
  }) {
    return {
      id: creator.id,
      name: creator.name,
      email: creator.email,
      image: creator.image || undefined,
      bio: creator.bio || undefined,
      headline: creator.headline || undefined,
    };
  }

  /**
   * Transforms asset reference (URLs handled by asset service)
   */
  private transformAssetReference(asset: {
    id: string;
    fileName: string;
    mimeType: string;
    objectKey: string;
  }) {
    return {
      id: asset.id,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      // URL will be generated by asset service based on objectKey
      url: undefined,
    };
  }

  /**
   * Transforms video asset reference with mux data
   */
  private transformVideoAssetReference(
    asset: Asset & {
      muxPlaybackId: string | null;
      duration: number | null;
      status?: AssetStatus | null;
    },
  ) {
    return {
      id: asset.id,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      url: undefined,
      muxPlaybackId: asset.muxPlaybackId || undefined,
      duration: asset.duration || undefined,
      status: asset.status || undefined,
      thumbnailUrl: undefined,
    };
  }

  /**
   * Calculates course statistics
   */
  private calculateCourseStatistics(
    course: Course & {
      chapters: (CourseChapter & {
        lessons: Lesson[];
      })[];
    },
  ) {
    const lessonCount = course.chapters.reduce(
      (count, chapter) => count + chapter.lessons.length,
      0,
    );

    const chapterCount = course.chapters.length;

    return {
      lessonCount,
      chapterCount,
      durationSeconds: course.durationSeconds,
      durationFormatted: this.formatDuration(course.durationSeconds),
      enrollmentCount: course.enrollmentCount,
      averageRating: course.averageRating,
      reviewCount: course.reviewCount,
    };
  }

  /**
   * Calculates effective price considering sales
   */
  private calculateEffectivePrice(course: PriceBag): number {
    const basePrice = Number(course.price) || 0;

    if (course.salePrice && this.isSaleActive(course)) {
      return Number(course.salePrice);
    }

    return basePrice;
  }

  /**
   * Checks if sale is currently active
   */
  private isSaleActive(course: PriceBag): boolean {
    if (!course.salePrice) return false;
    if (!course.salePriceEndDate) return true; // No end date means perpetual sale
    return new Date() < course.salePriceEndDate;
  }

  /**
   * Formats price for display
   */
  private formatPrice(course: PriceBag): string {
    const effectivePrice = this.calculateEffectivePrice(course);

    if (effectivePrice === 0) {
      return 'Free';
    }

    // Format with Indian Rupee symbol (can be made configurable)
    return `₹${effectivePrice.toLocaleString('en-IN')}`;
  }

  /**
   * Formats duration from seconds to human-readable format
   */
  private formatDuration(seconds: number): string {
    if (!seconds || seconds === 0) return '0m';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }

    return `${minutes}m`;
  }

  /**
   * Parses lesson content JSON safely
   */
  private parseLessonContent(content: unknown): unknown {
    if (!content) return undefined;

    try {
      return typeof content === 'string' ? JSON.parse(content) : content;
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to parse lesson content:', error);
      return undefined;
    }
  }
}
