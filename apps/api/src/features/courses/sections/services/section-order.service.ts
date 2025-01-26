import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { SectionValidationService } from "./section-validation.service";

@Injectable()
export class SectionOrderService {
  private readonly logger = new Logger(SectionOrderService.name);
  public readonly POSITION_INCREMENT = "1000000";

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
  ) {}

  /**
   * Get initial position for a new section
   * Places it at the end with POSITION_INCREMENT spacing
   */
  async getInitialPosition(courseId: string): Promise<string> {
    const lastSection = await this.prisma.section.findFirst({
      where: { courseId },
      orderBy: { position: "desc" },
    });

    if (!lastSection) {
      return this.POSITION_INCREMENT;
    }

    return (
      BigInt(lastSection.position) + BigInt(this.POSITION_INCREMENT)
    ).toString();
  }

  /**
   * Reorder a section relative to another section
   * Uses lexicographical ordering with string positions
   */
  async reorder(
    courseId: string,
    sourceSectionId: string,
    targetSectionId: string,
    position: "before" | "after",
  ): Promise<void> {
    try {
      // Validate both sections exist and belong to the course
      const [sourceSection, targetSection] = await Promise.all([
        this.validationService.validateSectionExists(sourceSectionId, courseId),
        this.validationService.validateSectionExists(targetSectionId, courseId),
      ]);

      if (!(sourceSection && targetSection)) {
        throw new NotFoundException("One or both sections not found in course");
      }

      // Get surrounding sections for position calculation
      const sections = await this.prisma.section.findMany({
        where: { courseId },
        orderBy: { position: "asc" },
        select: { id: true, position: true },
      });

      let newPosition: string;

      if (position === "before") {
        // Find the section before the target (if any)
        const targetIndex = sections.findIndex((s) => s.id === targetSectionId);
        const prevSection = targetIndex > 0 ? sections[targetIndex - 1] : null;

        if (prevSection) {
          // Place halfway between previous and target
          newPosition = (
            (BigInt(prevSection.position) + BigInt(targetSection.position)) /
            BigInt(2)
          ).toString();
        } else {
          // If no previous section, place halfway between '0' and target
          newPosition = (BigInt(targetSection.position) / BigInt(2)).toString();
        }
      } else {
        // Find the section after the target (if any)
        const targetIndex = sections.findIndex((s) => s.id === targetSectionId);
        const nextSection =
          targetIndex < sections.length - 1 ? sections[targetIndex + 1] : null;

        if (nextSection) {
          // Place halfway between target and next
          newPosition = (
            (BigInt(targetSection.position) + BigInt(nextSection.position)) /
            BigInt(2)
          ).toString();
        } else {
          // If no next section, add POSITION_INCREMENT to target
          newPosition = (
            BigInt(targetSection.position) + BigInt(this.POSITION_INCREMENT)
          ).toString();
        }
      }

      // Update the source section's position
      await this.prisma.section.update({
        where: { id: sourceSectionId },
        data: { position: newPosition },
      });

      this.logger.log(
        `Successfully reordered section ${sourceSectionId} ${position} ${targetSectionId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error reordering section ${sourceSectionId} ${position} ${targetSectionId}: ${error.message}`,
      );
      throw error;
    }
  }
}
