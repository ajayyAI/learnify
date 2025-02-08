import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { AssetType, Content, ContentType } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { z } from "zod";
import { ContentResponseDto } from "../dto/content-response.dto";
import {
  DocumentContentSchema,
  UpdateContentDto,
  VideoContentSchema,
} from "../dto/content.dto";
import { ContentValidationService } from "./content-validation.service";

type VideoContentUpdate = z.infer<typeof VideoContentSchema>;
type DocumentContentUpdate = z.infer<typeof DocumentContentSchema>;
type UpdateContent = VideoContentUpdate | DocumentContentUpdate;

@Injectable()
export class ContentUpdatingService {
  private readonly logger = new Logger(ContentUpdatingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ContentValidationService,
  ) {}

  async update(
    contentId: string,
    sectionId: string,
    updateContentDto: UpdateContentDto,
  ): Promise<ContentResponseDto> {
    try {
      const existingContent: Content =
        await this.validationService.validateContentExists(
          contentId,
          sectionId,
        );

      let parsedData: UpdateContent;
      switch (existingContent.type) {
        case ContentType.VIDEO:
          parsedData = await this.validateVideoContent(updateContentDto);
          break;
        case ContentType.DOCUMENT:
          parsedData = await this.validateDocumentContent(updateContentDto);
          break;
        default:
          throw new BadRequestException("Unsupported content type for update");
      }

      const payload: Prisma.ContentUpdateInput = this.buildUpdatePayload(
        existingContent.type,
        parsedData,
        existingContent,
      );

      const updatedContent = await this.prisma.content.update({
        where: { id: contentId },
        data: payload,
      });

      return updatedContent;
    } catch (error) {
      this.logger.error(
        `Error updating content ${contentId} in section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  private async validateVideoContent(
    updateContentDto: UpdateContentDto,
  ): Promise<VideoContentUpdate> {
    const validation = VideoContentSchema.safeParse(updateContentDto);
    if (!validation.success) {
      throw new BadRequestException(validation.error.errors);
    }
    const data: VideoContentUpdate = validation.data;

    if (data.videoId) {
      const asset = await this.prisma.asset.findUnique({
        where: { id: data.videoId },
        include: { videoDetails: true },
      });

      if (!asset || asset.type !== AssetType.VIDEO) {
        throw new BadRequestException("Invalid video asset");
      }

      if (data.duration === undefined && asset.videoDetails?.duration) {
        data.duration = asset.videoDetails.duration;
      }
    }

    return data;
  }

  private async validateDocumentContent(
    updateContentDto: UpdateContentDto,
  ): Promise<DocumentContentUpdate> {
    const validation = DocumentContentSchema.safeParse(updateContentDto);
    if (!validation.success) {
      throw new BadRequestException(validation.error.errors);
    }
    const data: DocumentContentUpdate = validation.data;

    if (data.content?.attachments) {
      const assets = await this.prisma.asset.findMany({
        where: { id: { in: data.content.attachments } },
      });

      if (assets.length !== data.content.attachments.length) {
        throw new BadRequestException("One or more attachments not found");
      }

      const invalidAssets = assets.filter(
        (a) => a.type !== AssetType.DOCUMENT && a.type !== AssetType.OTHER,
      );
      if (invalidAssets.length > 0) {
        throw new BadRequestException("Invalid attachment type(s)");
      }
    }

    return data;
  }

  private buildUpdatePayload(
    type: ContentType,
    data: UpdateContent,
    existingContent: Content,
  ): Prisma.ContentUpdateInput {
    const payload: Prisma.ContentUpdateInput = {
      title: data.title,
      description: data.description,
      isPreview: data.isPreview,
      isFree: data.isFree,
    };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) delete payload[key];
    });

    switch (type) {
      case ContentType.VIDEO: {
        const videoData = data as VideoContentUpdate;
        if (videoData.videoId) {
          payload.video = { connect: { id: videoData.videoId } };
        }
        payload.duration = videoData.duration;
        break;
      }
      case ContentType.DOCUMENT: {
        const docData = data as DocumentContentUpdate;
        const existingDocContent =
          // biome-ignore lint/suspicious/noExplicitAny: ignore
          (existingContent.content as Record<string, any>) || {};
        payload.content = {
          ...existingDocContent,
          text: docData.content?.text ?? existingDocContent.text,
          attachments:
            docData.content?.attachments ?? existingDocContent.attachments,
        };
        break;
      }
      default:
        throw new BadRequestException("Invalid content type");
    }

    return payload;
  }
}
