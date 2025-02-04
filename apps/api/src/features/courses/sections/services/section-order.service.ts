import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { SectionValidationService } from "./section-validation.service";

@Injectable()
export class SectionOrderService {
  private readonly logger = new Logger(SectionOrderService.name);
  public readonly POSITION_INCREMENT: bigint = BigInt(1000000);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
  ) {}

  /**
   * Returns the initial position for a new section.
   * If there are no sections, returns the POSITION_INCREMENT.
   * Otherwise, returns the last section's position plus POSITION_INCREMENT.
   */
  async getInitialPosition(courseId: string): Promise<bigint> {
    const lastSection = await this.prisma.section.findFirst({
      where: { courseId },
      orderBy: { position: "desc" },
    });

    if (!lastSection) {
      return this.POSITION_INCREMENT;
    }

    // Ensure that the returned position is a BigInt.
    const lastPos = BigInt(lastSection.position);
    return lastPos + this.POSITION_INCREMENT;
  }

  /**
   * Rebalances all section positions for a course.
   * This ensures even spacing between positions.
   */
  private async rebalancePositions(courseId: string): Promise<void> {
    this.logger.log(`Rebalancing positions for course ${courseId}`);

    // Retrieve all sections for the given course, ordered ascending by position.
    const sections = await this.prisma.section.findMany({
      where: { courseId },
      orderBy: { position: "asc" },
      select: { id: true },
    });

    // Update each section with a new position: increment * (index + 1)
    const updates = sections.map((section, index) => {
      const newPosition = this.POSITION_INCREMENT * BigInt(index + 1);
      return this.prisma.section.update({
        where: { id: section.id },
        data: { position: newPosition },
      });
    });

    await this.prisma.$transaction(updates);
    this.logger.log(`Successfully rebalanced ${sections.length} sections`);
  }

  /**
   * Calculates a new position between two given positions.
   * Returns null if the positions are too close (which signals a need to rebalance).
   *
   * @param prevPosition The previous section's position (or null if none)
   * @param nextPosition The next section's position (or null if none)
   * @returns The new position as a BigInt or null if a rebalance is needed.
   */
  private calculatePosition(
    prevPosition: bigint | null,
    nextPosition: bigint | null,
  ): bigint | null {
    // When no boundaries exist, return the initial increment.
    if (prevPosition === null && nextPosition === null) {
      return this.POSITION_INCREMENT;
    }

    // If there is no previous position, position the new section halfway before the next.
    if (prevPosition === null) {
      // biome-ignore lint/style/noNonNullAssertion: <explanation>
      return nextPosition! / BigInt(2);
    }

    // If there is no next position, simply add the increment to the previous.
    if (nextPosition === null) {
      return prevPosition + this.POSITION_INCREMENT;
    }

    // Calculate the average position.
    const newPos = (prevPosition + nextPosition) / BigInt(2);

    // If the new position equals either boundary, the gap is too small.
    if (newPos === prevPosition || newPos === nextPosition) {
      return null;
    }

    return newPos;
  }

  /**
   * Reorders a section relative to another section.
   * The "position" parameter indicates whether to place the source section
   * before or after the target section.
   *
   * @param courseId The course id
   * @param sourceSectionId The section id to be moved
   * @param targetSectionId The section id that serves as reference
   * @param position "before" or "after" the target section
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async reorder(
    courseId: string,
    sourceSectionId: string,
    targetSectionId: string,
    position: "before" | "after",
  ): Promise<void> {
    try {
      // Validate that both sections exist and belong to the course.
      const [sourceSection, targetSection] = await Promise.all([
        this.validationService.validateSectionExists(sourceSectionId, courseId),
        this.validationService.validateSectionExists(targetSectionId, courseId),
      ]);

      if (!(sourceSection && targetSection)) {
        throw new NotFoundException("One or both sections not found in course");
      }

      // If the source and target sections are the same, nothing to do.
      if (sourceSectionId === targetSectionId) {
        this.logger.log(
          "Source and target sections are the same, skipping reorder",
        );
        return;
      }

      // Fetch all sections of the course in order.
      const sections = await this.prisma.section.findMany({
        where: { courseId },
        orderBy: { position: "asc" },
        select: { id: true, position: true },
      });

      const targetIndex = sections.findIndex((s) => s.id === targetSectionId);
      if (targetIndex === -1) {
        throw new NotFoundException("Target section not found in ordered list");
      }

      let newPosition: bigint | null;

      if (position === "before") {
        // Get the previous section's position if it exists.
        const prevSection = targetIndex > 0 ? sections[targetIndex - 1] : null;
        const prevPos = prevSection ? BigInt(prevSection.position) : null;
        const targetPos = BigInt(targetSection.position);
        newPosition = this.calculatePosition(prevPos, targetPos);
      } else {
        // Get the next section's position if it exists.
        const nextSection =
          targetIndex < sections.length - 1 ? sections[targetIndex + 1] : null;
        const targetPos = BigInt(targetSection.position);
        const nextPos = nextSection ? BigInt(nextSection.position) : null;
        newPosition = this.calculatePosition(targetPos, nextPos);
      }

      // If the gap is too small, rebalance positions and retry.
      if (newPosition === null) {
        this.logger.log("Positions too close, initiating rebalance");
        await this.rebalancePositions(courseId);
        return this.reorder(
          courseId,
          sourceSectionId,
          targetSectionId,
          position,
        );
      }

      // Update the source section's position.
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
