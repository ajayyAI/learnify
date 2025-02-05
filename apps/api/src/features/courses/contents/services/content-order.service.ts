import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { ContentValidationService } from "./content-validation.service";
import { Content } from "@prisma/client";

@Injectable()
export class ContentOrderService {
  private readonly logger = new Logger(ContentOrderService.name);
  public readonly POSITION_INCREMENT: bigint = BigInt(1000000);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ContentValidationService,
  ) {}

  /**
   * Get initial position for a new content
   * Places it at the end with POSITION_INCREMENT spacing
   */
  async getInitialPosition(sectionId: string): Promise<bigint> {
    const lastContent = await this.prisma.content.findFirst({
      where: { sectionId },
      orderBy: { position: "desc" },
    });

    if (!lastContent) {
      return this.POSITION_INCREMENT;
    }

    return BigInt(lastContent.position) + this.POSITION_INCREMENT;
  }

  /**
   * Reorder a content relative to another content
   * Uses lexicographical ordering with string positions
   */
  async reorderContent(
    sourceContentId: string,
    targetContentId: string,
    position: "before" | "after",
    sectionId: string,
  ): Promise<Content> {
    try {
      // Validate both contents exist and belong to the section
      const [sourceContent, targetContent] = await Promise.all([
        this.validationService.validateContentExists(
          sourceContentId,
          sectionId,
        ),
        this.validationService.validateContentExists(
          targetContentId,
          sectionId,
        ),
      ]);

      if (!(sourceContent && targetContent)) {
        throw new NotFoundException(
          "One or both contents not found in section",
        );
      }

      // Get surrounding contents for position calculation
      const contents = await this.prisma.content.findMany({
        where: { sectionId },
        orderBy: { position: "asc" },
        select: { id: true, position: true },
      });

      let newPosition: bigint;

      if (position === "before") {
        // Find the content before the target (if any)
        const targetIndex = contents.findIndex((c) => c.id === targetContentId);
        const prevContent = targetIndex > 0 ? contents[targetIndex - 1] : null;

        if (prevContent) {
          // Place halfway between previous and target
          newPosition = (
            (BigInt(prevContent.position) + BigInt(targetContent.position)) /
            BigInt(2)
          );
        } else {
          // If no previous content, place halfway between '0' and target
          newPosition = BigInt(targetContent.position) / BigInt(2);
        }
      } else {
        // Find the content after the target (if any)
        const targetIndex = contents.findIndex((c) => c.id === targetContentId);
        const nextContent =
          targetIndex < contents.length - 1 ? contents[targetIndex + 1] : null;

        if (nextContent) {
          // Place halfway between target and next
          newPosition = (
            (BigInt(targetContent.position) + BigInt(nextContent.position)) /
            BigInt(2)
          );
        } else {
          // If no next content, add POSITION_INCREMENT to target
          newPosition = BigInt(targetContent.position) + this.POSITION_INCREMENT;
        }
      }

      // Update the source content's position
      const updatedContent = await this.prisma.content.update({
        where: { id: sourceContentId },
        data: { position: newPosition },
      });

      this.logger.log(
        `Successfully reordered content ${sourceContentId} ${position} ${targetContentId}`,
      );
      return updatedContent;
    } catch (error) {
      this.logger.error(
        `Error reordering content ${sourceContentId} relative to ${targetContentId}: ${error.message}`,
      );
      throw error;
    }
  }
}
