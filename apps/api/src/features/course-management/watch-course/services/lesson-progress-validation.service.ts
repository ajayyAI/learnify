import { Injectable, Logger } from "@nestjs/common";
import { ContentType } from "@prisma/client";
import { PROGRESS_THRESHOLD_PERCENTAGE } from "../constants/progress-tracking.constants";
import { UpdateLessonProgressRequest } from "../interfaces/watching.interface";

/**
 * Service responsible for validating lesson progress data
 * Follows industry-standard practices for video progress tracking
 */
@Injectable()
export class LessonProgressValidationService {
  private readonly logger = new Logger(LessonProgressValidationService.name);

  /**
   * Validate progress data to ensure it meets requirements and industry standards
   * @param data - Progress data to validate
   * @param lessonDuration - Duration of the lesson in seconds (if available)
   * @param contentType - Type of content (VIDEO, DOCUMENT, etc.)
   * @returns Validated progress data
   */
  // biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  validateProgressData(
    data: UpdateLessonProgressRequest,
    lessonDuration?: number,
    contentType?: ContentType,
  ): UpdateLessonProgressRequest {
    const validated: UpdateLessonProgressRequest = {};

    // Validate isCompleted (boolean)
    if (data.isCompleted !== undefined) {
      validated.isCompleted = Boolean(data.isCompleted);
    }

    // Validate lastPositionSeconds (non-negative integer)
    if (data.lastPositionSeconds !== undefined) {
      validated.lastPositionSeconds = Math.max(
        0,
        Math.round(Number(data.lastPositionSeconds)),
      );
    }

    // Validate progressPercentage (0-100)
    if (data.progressPercentage !== undefined) {
      validated.progressPercentage = Math.max(
        0,
        Math.min(100, Math.round(Number(data.progressPercentage))),
      );
    }

    // Validate timeSpentSeconds (non-negative integer)
    if (data.timeSpentSeconds !== undefined) {
      validated.timeSpentSeconds = Math.max(
        0,
        Math.round(Number(data.timeSpentSeconds)),
      );
    }

    // Validate watchedSeconds (non-negative integer)
    if (data.watchedSeconds !== undefined) {
      validated.watchedSeconds = Math.max(
        0,
        Math.round(Number(data.watchedSeconds)),
      );
    }

    // Industry-standard validation for video content
    if (
      contentType === ContentType.VIDEO &&
      lessonDuration &&
      validated.isCompleted
    ) {
      // Ensure minimum watch threshold is met for completion
      if (validated.watchedSeconds !== undefined) {
        const watchPercentage =
          (validated.watchedSeconds / lessonDuration) * 100;

        // If marked as complete but threshold not met, override completion status
        if (watchPercentage < PROGRESS_THRESHOLD_PERCENTAGE) {
          validated.isCompleted = false;
          this.logger.warn(
            `Prevented invalid completion: watchedSeconds (${validated.watchedSeconds}) ` +
              `is less than required threshold (${PROGRESS_THRESHOLD_PERCENTAGE}%) of duration (${lessonDuration})`,
          );
        }
      } else if (validated.progressPercentage !== undefined) {
        // If no watchedSeconds but progressPercentage is provided, use that
        if (validated.progressPercentage < PROGRESS_THRESHOLD_PERCENTAGE) {
          validated.isCompleted = false;
          this.logger.warn(
            `Prevented invalid completion: progressPercentage (${validated.progressPercentage}%) ` +
              `is less than required threshold (${PROGRESS_THRESHOLD_PERCENTAGE}%)`,
          );
        }
      }
    }

    return validated;
  }

  /**
   * Prepare progress update data based on validated input
   * @param data - Validated progress data
   * @param isNew - Whether this is a new progress record
   * @returns Update data for Prisma create or update operations
   */
  prepareProgressUpdateData(
    data: UpdateLessonProgressRequest,
    _isNew = false,
  ): { create: Record<string, unknown>; update: Record<string, unknown> } {
    // Create separate objects for create and update operations
    const createData: Record<string, unknown> = {};
    const updateData: Record<string, unknown> = {};

    // Update lastPositionSeconds if provided
    if (data.lastPositionSeconds !== undefined) {
      createData.lastPositionSeconds = data.lastPositionSeconds;
      updateData.lastPositionSeconds = data.lastPositionSeconds;
    }

    // Update timeSpentSeconds if provided
    if (data.timeSpentSeconds !== undefined) {
      // For create operations, use the direct value
      createData.timeSpentSeconds = data.timeSpentSeconds;

      // For update operations, use the increment syntax
      updateData.timeSpentSeconds = {
        increment: data.timeSpentSeconds,
      };
    }

    // Update watchedSeconds if provided
    if (data.watchedSeconds !== undefined) {
      createData.watchedSeconds = data.watchedSeconds;
      updateData.watchedSeconds = data.watchedSeconds;
    }

    // Update progressPercentage if provided
    if (data.progressPercentage !== undefined) {
      createData.progressPercentage = data.progressPercentage;
      updateData.progressPercentage = data.progressPercentage;
    }

    // Update completion status if provided
    if (data.isCompleted !== undefined) {
      createData.isCompleted = data.isCompleted;
      updateData.isCompleted = data.isCompleted;

      // Set completedAt timestamp if lesson is being marked as completed
      if (data.isCompleted) {
        const completionDate = new Date();
        createData.completedAt = completionDate;
        updateData.completedAt = completionDate;
      }

      // Clear completedAt if lesson is being marked as incomplete
      if (!data.isCompleted) {
        createData.completedAt = null;
        updateData.completedAt = null;
      }
    }

    return { create: createData, update: updateData };
  }
}
