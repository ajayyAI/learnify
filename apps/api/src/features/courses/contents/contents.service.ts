import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Content, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { ContentResponseDto } from "./dto/content-response.dto";
import { CreateContentDto, UpdateContentDto } from "./dto/content.dto";
import { ContentOrderService } from "./services/content-order.service";
import { ContentValidationService } from "./services/content-validation.service";

interface ContentData {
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
  videoId?: string;
  duration?: number;
  rubric?: Array<{ id: string }>;
  dueDate?: Date;
  timeLimit?: number;
}

@Injectable()
export class ContentsService {
  private readonly logger = new Logger(ContentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orderService: ContentOrderService,
    private readonly validationService: ContentValidationService,
  ) {}

  private mapContentToDto(content: Content): ContentResponseDto {
    return {
      ...content,
      content: content.content as Prisma.JsonValue,
    };
  }

  private validateAdminAccess(user: TUser): void {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Only admins can perform this action");
    }
  }

  private prepareContentData(
    dto: CreateContentDto | UpdateContentDto,
    existingContent?: Content,
  ): Prisma.JsonValue {
    const {
      type,
      title,
      description,
      isPreview,
      isFree,
      videoId,
      attachments,
      ...contentTypeData
    } = dto;

    const existing = existingContent?.content as ContentData;

    switch (type) {
      case "VIDEO":
        return {
          duration: contentTypeData.duration ?? existing?.duration,
        };
      case "DOCUMENT":
        return {
          body: contentTypeData.content ?? existing?.body,
          attachments: attachments || existing?.attachments || [],
        };
      case "QUIZ":
        return {
          questions: contentTypeData.questions ?? existing?.questions,
          passingScore: contentTypeData.passingScore ?? existing?.passingScore,
          timeLimit: contentTypeData.timeLimit ?? existing?.timeLimit,
          attachments: attachments || existing?.attachments || [],
        };
      case "ASSIGNMENT":
        return {
          instructions: contentTypeData.instructions ?? existing?.instructions,
          rubric: contentTypeData.rubric ?? existing?.rubric ?? [],
          dueDate: contentTypeData.dueDate ?? existing?.dueDate,
          maxAttempts: contentTypeData.maxAttempts ?? existing?.maxAttempts,
          attachments: attachments || existing?.attachments || [],
        };
      default:
        return contentTypeData;
    }
  }

  private hasContentTypeData(dto: UpdateContentDto, type: string): boolean {
    switch (type) {
      case "VIDEO":
        return "duration" in dto;
      case "DOCUMENT":
        return "content" in dto || "attachments" in dto;
      case "QUIZ":
        return (
          "questions" in dto ||
          "passingScore" in dto ||
          "timeLimit" in dto ||
          "attachments" in dto
        );
      case "ASSIGNMENT":
        return (
          "instructions" in dto ||
          "rubric" in dto ||
          "dueDate" in dto ||
          "maxAttempts" in dto ||
          "attachments" in dto
        );
      default:
        return false;
    }
  }

  async create(
    sectionId: string,
    dto: CreateContentDto,
    user: TUser,
  ): Promise<ContentResponseDto> {
    try {
      await this.validateAdminAccess(user);
      await this.validationService.validateSectionExists(sectionId);
      await this.validationService.validateContentAssets(dto);

      const position = await this.orderService.getInitialPosition(sectionId);
      const { type, title, description, isPreview, isFree, videoId } = dto;

      const content = await this.prisma.content.create({
        data: {
          type,
          title,
          description,
          isPreview,
          isFree,
          position,
          sectionId,
          videoId,
          isPublished: false,
          content: this.prepareContentData(dto),
        },
        include: {
          video: {
            include: {
              videoDetails: true,
            },
          },
        },
      });

      this.logger.log(`Created content ${content.id} in section ${sectionId}`);
      return this.mapContentToDto(content);
    } catch (error) {
      this.logger.error(
        `Error creating content in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async findAll(sectionId: string, user: TUser): Promise<ContentResponseDto[]> {
    try {
      await this.validationService.validateSectionExists(sectionId);

      const contents = await this.prisma.content.findMany({
        where: {
          sectionId,
          isPublished: user.role === UserRole.ADMIN ? false : undefined,
        },
        orderBy: { position: "asc" },
        include: {
          video: {
            include: {
              videoDetails: true,
            },
          },
        },
      });

      return contents.map((content) => this.mapContentToDto(content));
    } catch (error) {
      this.logger.error(
        `Error finding contents in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async findOne(
    contentId: string,
    sectionId: string,
    user: TUser,
  ): Promise<ContentResponseDto> {
    try {
      const content = await this.prisma.content.findFirst({
        where: {
          id: contentId,
          sectionId,
          isPublished: user.role === UserRole.ADMIN ? false : undefined,
        },
        include: {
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

      return this.mapContentToDto(content);
    } catch (error) {
      this.logger.error(
        `Error finding content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async update(
    contentId: string,
    sectionId: string,
    dto: UpdateContentDto,
    user: TUser,
  ): Promise<ContentResponseDto> {
    try {
      await this.validateAdminAccess(user);
      const existingContent =
        await this.validationService.validateContentExists(
          contentId,
          sectionId,
        );

      if (dto.type && dto.type !== existingContent.type) {
        throw new ForbiddenException(
          "Content type cannot be changed after creation",
        );
      }

      // If videoId is being updated, validate the new video
      if (dto.videoId && dto.videoId !== existingContent.videoId) {
        await this.validationService.validateContentAssets({
          ...dto,
          type: existingContent.type,
        });
      }

      // Only update content if we have content-specific data
      const contentUpdate = this.hasContentTypeData(dto, existingContent.type)
        ? this.prepareContentData(
            { ...dto, type: existingContent.type },
            existingContent,
          )
        : undefined;

      const { type, videoId, ...updateData } = dto;
      const updatedContent = await this.prisma.content.update({
        where: { id: contentId },
        data: {
          ...updateData,
          videoId: videoId === undefined ? existingContent.videoId : videoId,
          ...(contentUpdate ? { content: contentUpdate } : {}),
        },
        include: {
          video: {
            include: {
              videoDetails: true,
            },
          },
        },
      });

      this.logger.log(`Updated content ${contentId} in section ${sectionId}`);
      return this.mapContentToDto(updatedContent);
    } catch (error) {
      this.logger.error(
        `Error updating content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async remove(
    contentId: string,
    sectionId: string,
    user: TUser,
  ): Promise<void> {
    try {
      await this.validateAdminAccess(user);
      const content = await this.validationService.validateContentExists(
        contentId,
        sectionId,
      );

      if (content.isPublished) {
        throw new BadRequestException(
          "Cannot delete published content. Unpublish it first.",
        );
      }

      await this.prisma.content.delete({
        where: { id: contentId },
      });

      this.logger.log(`Deleted content ${contentId} from section ${sectionId}`);
    } catch (error) {
      this.logger.error(
        `Error deleting content ${contentId} from section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async publish(
    contentId: string,
    sectionId: string,
    user: TUser,
  ): Promise<void> {
    try {
      await this.validateAdminAccess(user);

      // Validate content is ready to be published
      const validationResult = await this.validationService.validateForPublish(
        contentId,
        sectionId,
      );

      if (!validationResult.isValid) {
        throw new BadRequestException({
          message: "Content validation failed",
          errors: validationResult.errors,
        });
      }

      await this.prisma.content.update({
        where: { id: contentId },
        data: {
          isPublished: true,
          ...(validationResult.metadata?.duration && {
            duration: validationResult.metadata.duration,
          }),
        },
      });

      this.logger.log(`Published content ${contentId} in section ${sectionId}`);
    } catch (error) {
      this.logger.error(
        `Error publishing content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async unpublish(
    contentId: string,
    sectionId: string,
    user: TUser,
  ): Promise<void> {
    try {
      await this.validateAdminAccess(user);
      await this.validationService.validateForUnpublish(contentId, sectionId);

      await this.prisma.content.update({
        where: { id: contentId },
        data: { isPublished: false },
      });

      this.logger.log(
        `Unpublished content ${contentId} in section ${sectionId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error unpublishing content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  async reorder(
    contentId: string,
    sectionId: string,
    targetContentId: string,
    position: "before" | "after",
    user: TUser,
  ): Promise<void> {
    try {
      await this.validateAdminAccess(user);
      await this.orderService.reorderContent(
        contentId,
        targetContentId,
        position,
        sectionId,
      );
      this.logger.log(
        `Reordered content ${contentId} ${position} ${targetContentId} in section ${sectionId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error reordering content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }
}
