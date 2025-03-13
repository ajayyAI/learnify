import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Asset,
  AssetStatus,
  AssetType,
  ContentType,
  Lesson,
  Prisma,
  PublishStatus,
  ResourceType,
} from "@prisma/client";
import { StatusUpdateDto } from "../dto";
import {
  isValidUrl,
  validateLessonDocumentContent,
} from "../utils/lesson.utils";

/**
 * Repository for managing lesson publication status
 */
@Injectable()
export class LessonStatusRepository {
  private readonly logger = new Logger(LessonStatusRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update lesson status (publish/unpublish)
   * @param id - Lesson ID
   * @param data - Status update data
   * @returns The updated lesson
   * @throws NotFoundException if the lesson is not found
   * @throws BadRequestException if validation fails
   */
  async updateStatus(id: string, data: StatusUpdateDto): Promise<Lesson> {
    const lesson = await this.findLesson(id);

    if (lesson.status === data.status) {
      lesson.chapter = undefined;
      lesson.resources = undefined;
      return lesson;
    }

    if (data.status === PublishStatus.PUBLISHED) {
      this.validateForPublishing(lesson);
    }

    const updateData: Prisma.LessonUpdateInput = {
      status: data.status,
      publishedAt: data.status === PublishStatus.PUBLISHED ? new Date() : null,
    };

    this.logger.log(`Updating lesson ${id} status to ${data.status}`);
    return this.prisma.lesson.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Find a lesson with all its relations needed for validation
   * @param id - Lesson ID
   * @returns The lesson with its relations
   * @throws NotFoundException if the lesson is not found
   */
  private async findLesson(id: string): Promise<
    Lesson & {
      chapter: { course: { id: string; status: string } } | null;
      mediaAsset: Asset | null;
      resources: Array<{
        title: string;
        resourceType: string;
        externalUrl?: string;
        asset?: { status: string };
      }>;
    }
  > {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        chapter: {
          select: {
            course: { select: { id: true, status: true } },
          },
        },
        mediaAsset: true,
        resources: {
          include: { asset: true },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson with ID '${id}' not found`);
    }

    return lesson;
  }

  /**
   * Validate a lesson for publishing
   * @param lesson - The lesson to validate
   * @throws BadRequestException if validation fails
   */
  private validateForPublishing(
    lesson: Lesson & {
      mediaAsset: Asset | null;
      resources: Array<{
        title: string;
        resourceType: string;
        externalUrl?: string;
        asset?: { status: string };
      }>;
    },
  ): void {
    // Content type validation
    if (lesson.contentType === ContentType.DOCUMENT) {
      this.validateDocumentContent(lesson);
    } else if (lesson.contentType === ContentType.VIDEO) {
      this.validateVideoAsset(lesson.mediaAsset);
    }

    // Resource validation
    if (lesson.resources && lesson.resources.length > 0) {
      this.validateResources(lesson.resources);
    }
  }

  /**
   * Validate lesson document content
   * @param lesson - The lesson with document content
   * @throws BadRequestException if validation fails
   */
  private validateDocumentContent(lesson: Lesson): void {
    if (!lesson.content) {
      throw new BadRequestException(
        "Cannot publish lesson: Document content is missing.",
      );
    }

    try {
      validateLessonDocumentContent(lesson.content, false);
    } catch (error) {
      const errorMessage =
        error instanceof BadRequestException
          ? error.message
          : "Document validation failed";
      throw new BadRequestException(`Cannot publish lesson: ${errorMessage}`);
    }
  }

  /**
   * Validates video asset for publishing
   * @param mediaAsset - The media asset to validate
   * @throws BadRequestException if validation fails
   */
  private validateVideoAsset(mediaAsset: Asset | null): void {
    if (!mediaAsset) {
      throw new BadRequestException(
        "Cannot publish lesson: Video asset is missing.",
      );
    }

    if (mediaAsset.type !== AssetType.VIDEO) {
      throw new BadRequestException(
        "Cannot publish lesson: Provided asset is not of type VIDEO.",
      );
    }

    if (mediaAsset.status !== AssetStatus.READY) {
      throw new BadRequestException(
        "Cannot publish lesson: Video asset is not ready.",
      );
    }
  }

  /**
   * Validates lesson resources for publishing
   * @param resources - The resources to validate
   * @throws BadRequestException if validation fails
   */
  private validateResources(
    resources: Array<{
      title: string;
      resourceType: string;
      externalUrl?: string;
      asset?: { status: string };
    }>,
  ): void {
    resources.forEach((resource) => {
      if (resource.resourceType === ResourceType.INTERNAL) {
        this.validateInternalResource(resource);
      } else if (resource.resourceType === ResourceType.EXTERNAL) {
        this.validateExternalResource(resource);
      }
    });
  }

  /**
   * Validates internal resource for publishing
   * @param resource - The internal resource to validate
   * @throws BadRequestException if validation fails
   */
  private validateInternalResource(resource: {
    title: string;
    asset?: { status: string };
  }): void {
    if (!resource.asset) {
      throw new BadRequestException(
        `Cannot publish lesson: Internal resource "${resource.title}" is missing its asset.`,
      );
    }

    if (resource.asset.status !== AssetStatus.READY) {
      throw new BadRequestException(
        `Cannot publish lesson: Asset for resource "${resource.title}" is not ready.`,
      );
    }
  }

  /**
   * Validates external resource for publishing
   * @param resource - The external resource to validate
   * @throws BadRequestException if validation fails
   */
  private validateExternalResource(resource: {
    title: string;
    externalUrl?: string;
  }): void {
    if (!resource.externalUrl) {
      throw new BadRequestException(
        `Cannot publish lesson: External resource "${resource.title}" is missing its URL.`,
      );
    }

    if (!isValidUrl(resource.externalUrl)) {
      throw new BadRequestException(
        `Cannot publish lesson: External resource "${resource.title}" has an invalid URL.`,
      );
    }
  }
}
