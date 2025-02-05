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

  async create(
    sectionId: string,
    dto: CreateContentDto,
    user: TUser,
  ): Promise<ContentResponseDto> {
    try {
      this.validateAdminAccess(user);
      await this.validationService.validateSectionExists(sectionId);

      // Get the initial position (as BigInt) for the new content
      const position = await this.orderService.getInitialPosition(sectionId);

      const content = await this.prisma.content.create({
        data: {
          type: dto.type,
          title: dto.title,
          position,
          sectionId,
          isPublished: false,
          isPreview: false,
          isFree: false,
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
          isPublished: user.role === UserRole.ADMIN ? undefined : true,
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
      const content = await this.prisma.content.findUnique({
        where: {
          id: contentId,
          sectionId,
          isPublished: user.role === UserRole.ADMIN ? undefined : true,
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
      this.validateAdminAccess(user);
      const existingContent = await this.validationService.validateContentExists(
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

      const { type, ...updateData } = dto;
      const updatedContent = await this.prisma.content.update({
        where: { id: contentId },
        data: updateData,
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
      this.validateAdminAccess(user);
      const content = await this.validationService.validateContentExists(
        contentId,
        sectionId,
      );

      if (content.isPublished) {
        throw new BadRequestException(
          "Cannot delete published content. Unpublish it first.",
        );
      }

      await this.prisma.$transaction(async (tx) => {
        // Delete the content
        await tx.content.delete({
          where: { id: contentId },
        });

        // Fetch remaining contents with positions greater than the deleted content's position
        const remainingContents = await tx.content.findMany({
          where: {
            sectionId,
            position: {
              gt: content.position,
            },
          },
          orderBy: { position: "asc" },
          select: { id: true, position: true },
        });

        // Update the positions of the remaining contents
        if (remainingContents.length > 0) {
          await Promise.all(
            remainingContents.map((c) =>
              tx.content.update({
                where: { id: c.id },
                data: {
                  position: BigInt(c.position) - this.orderService.POSITION_INCREMENT,
                },
              }),
            ),
          );
          this.logger.log(
            `Reordered ${remainingContents.length} remaining contents`,
          );
        }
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
      this.validateAdminAccess(user);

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
      this.validateAdminAccess(user);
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
  ): Promise<ContentResponseDto> {
    try {
      this.validateAdminAccess(user);
      const updatedContent = await this.orderService.reorderContent(
        contentId,
        targetContentId,
        position,
        sectionId,
      );
      this.logger.log(
        `Reordered content ${contentId} ${position} ${targetContentId} in section ${sectionId}`,
      );
      return updatedContent;
    } catch (error) {
      this.logger.error(
        `Error reordering content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }
}
