import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  AssetStatus,
  AssetType,
  Content,
  ContentType,
  Section,
} from "@prisma/client";
import { MediaService } from "src/features/media/media.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateContentDto } from "../dto/content.dto";

export interface ContentValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    duration?: number;
    attachmentsCount?: number;
  };
}

export interface ContentWithSection extends Content {
  section: Section;
}

@Injectable()
export class ContentValidationService {
  private readonly logger = new Logger(ContentValidationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  /**
   * Validate that a content exists and belongs to the given section
   */
  async validateContentExists(
    contentId: string,
    sectionId: string,
  ): Promise<ContentWithSection> {
    try {
      const content = await this.prisma.content.findUnique({
        where: {
          id: contentId,
          sectionId,
        },
        include: {
          section: true,
        },
      });

      if (!content) {
        throw new NotFoundException(
          `Content ${contentId} not found in section ${sectionId}`,
        );
      }

      return content;
    } catch (error) {
      this.logger.error(
        `Error validating content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Validate that a section exists
   */
  async validateSectionExists(sectionId: string): Promise<void> {
    try {
      const section = await this.prisma.section.findUnique({
        where: { id: sectionId },
      });

      if (!section) {
        throw new NotFoundException(`Section ${sectionId} not found`);
      }
    } catch (error) {
      this.logger.error(
        `Error validating section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Validate content assets based on content type
   */
  async validateContentAssets(content: CreateContentDto): Promise<void> {
    try {
      // Validate video if present
      if (content.type === ContentType.VIDEO) {
        if (!content.videoId) {
          throw new BadRequestException("Video content must have a videoId");
        }
        const videoAsset = await this.mediaService.findAssetWithId(
          content.videoId,
        );
        if (videoAsset.type !== AssetType.VIDEO) {
          throw new BadRequestException("Asset must be a video");
        }
        if (videoAsset.status !== AssetStatus.READY) {
          throw new BadRequestException("Video must be processed before using");
        }
      }

      // Validate attachments if present
      if (content.attachments?.length > 0) {
        await Promise.all(
          content.attachments.map(async (assetId: string) => {
            const asset = await this.mediaService.findAssetWithId(assetId);
            if (asset.type !== AssetType.DOCUMENT) {
              throw new BadRequestException(
                `Asset ${assetId} must be a document`,
              );
            }
            if (asset.status !== AssetStatus.READY) {
              throw new BadRequestException(
                `Asset ${assetId} must be processed before using`,
              );
            }
          }),
        );
      }
    } catch (error) {
      this.logger.error(
        `Error validating assets for content: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Validate content for publishing
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  async validateForPublish(
    contentId: string,
    sectionId: string,
  ): Promise<ContentValidationResult> {
    try {
      const content = await this.prisma.content.findFirst({
        where: {
          id: contentId,
          sectionId,
        },
        include: {
          section: {
            select: {
              isPublished: true,
              course: {
                select: {
                  status: true,
                },
              },
            },
          },
          video: {
            include: {
              videoDetails: true,
            },
          },
        },
      });

      if (!content) {
        throw new NotFoundException(
          `Content ${contentId} not found in section ${sectionId}`,
        );
      }

      const errors: string[] = [];
      const metadata: ContentValidationResult["metadata"] = {};

      // Validate basic content fields
      if (!content.title?.trim()) {
        errors.push("Content must have a title");
      }

      if (!content.description?.trim()) {
        errors.push("Content must have a description");
      }

      // Type-specific validation
      interface ContentTypeData {
        body?: string;
        attachments?: Array<{ id: string }>;
        questions?: Array<{
          question?: string;
          options?: string[];
          correctOption?: number;
        }>;
        passingScore?: number;
        maxAttempts?: number;
        instructions?: string;
      }

      const contentData = content.content as ContentTypeData;
      switch (content.type) {
        case ContentType.VIDEO: {
          if (!content.videoId) {
            errors.push("Video content must have a video");
          } else if (content.video?.videoDetails?.duration) {
            metadata.duration = content.video.videoDetails.duration;
          } else {
            errors.push("Video must have a duration");
          }
          break;
        }
        case ContentType.DOCUMENT: {
          if (!contentData?.body?.trim()) {
            errors.push("Document must have content");
          }
          if (contentData?.attachments?.length > 0) {
            metadata.attachmentsCount = contentData.attachments.length;
            // Validate all attachments exist and are ready
            await Promise.all(
              contentData.attachments.map(async (attachment) => {
                const asset = await this.mediaService.findAssetWithId(
                  attachment.id,
                );
                if (asset.status !== AssetStatus.READY) {
                  errors.push(
                    `Document attachment ${attachment.id} is not ready`,
                  );
                }
              }),
            );
          }
          break;
        }
        case ContentType.QUIZ: {
          if (contentData?.questions?.length > 0) {
            const invalidQuestions = contentData.questions.filter(
              (q) =>
                !(q.question?.trim() && q.options?.length > 0) ||
                q.correctOption === undefined,
            );
            if (invalidQuestions.length > 0) {
              errors.push(
                `Quiz has ${invalidQuestions.length} invalid question(s)`,
              );
            }
          } else {
            errors.push("Quiz must have at least one question");
          }
          if (!contentData?.passingScore || contentData.passingScore <= 0) {
            errors.push("Quiz must have a valid passing score");
          }
          if (contentData?.attachments?.length > 0) {
            metadata.attachmentsCount = contentData.attachments.length;
            // Validate all attachments exist and are ready
            await Promise.all(
              contentData.attachments.map(async (attachment) => {
                const asset = await this.mediaService.findAssetWithId(
                  attachment.id,
                );
                if (asset.status !== AssetStatus.READY) {
                  errors.push(
                    `Attachment ${attachment.id} must be processed before publishing`,
                  );
                }
              }),
            );
          }
          break;
        }
        case ContentType.ASSIGNMENT: {
          if (!contentData?.instructions?.trim()) {
            errors.push("Assignment must have instructions");
          }
          if (!contentData?.maxAttempts || contentData.maxAttempts <= 0) {
            errors.push("Assignment must have a valid maximum attempts value");
          }
          if (contentData?.attachments?.length > 0) {
            metadata.attachmentsCount = contentData.attachments.length;
            // Validate all attachments exist and are ready
            await Promise.all(
              contentData.attachments.map(async (attachment) => {
                const asset = await this.mediaService.findAssetWithId(
                  attachment.id,
                );
                if (asset.status !== AssetStatus.READY) {
                  errors.push(
                    `Assignment attachment ${attachment.id} is not ready`,
                  );
                }
              }),
            );
          }
          break;
        }
        default: {
          errors.push(`Unsupported content type: ${content.type}`);
          break;
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        metadata,
      };
    } catch (error) {
      this.logger.error(
        `Error validating content ${contentId} for publishing: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Validate content for unpublishing
   */
  async validateForUnpublish(
    contentId: string,
    sectionId: string,
  ): Promise<void> {
    try {
      const content = await this.validateContentExists(contentId, sectionId);

      if (!content.isPublished) {
        throw new BadRequestException(`Content ${contentId} is not published`);
      }

      // Check if section allows unpublishing
      if (content.section.isPublished) {
        throw new BadRequestException(
          "Cannot unpublish content in a published section",
        );
      }
    } catch (error) {
      this.logger.error(
        `Error validating content ${contentId} for unpublishing: ${error.message}`,
      );
      throw error;
    }
  }
}
