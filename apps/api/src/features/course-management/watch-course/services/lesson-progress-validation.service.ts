import { Injectable, Logger } from "@nestjs/common";
import { ContentType } from "@prisma/client";
import { PROGRESS_THRESHOLD_PERCENTAGE } from "../constants/progress-tracking.constants";
import { UpdateLessonProgressRequest } from "../interfaces/watching.interface";

/**
 * Interface for validation context to make decisions based on content type
 */
interface ValidationContext {
  contentType?: ContentType;
  lessonDuration?: number;
  existingProgress?: {
    watchedSeconds?: number;
    isCompleted?: boolean;
  };
  isManualCompletion: boolean;
}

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
   * @param context - Validation context with content type, duration, and existing progress
   * @returns Validated progress data
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  validateProgressData(
    data: UpdateLessonProgressRequest,
    context: ValidationContext,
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

    // Validate watchedSeconds (non-negative integer, capped at video duration if applicable)
    if (data.watchedSeconds !== undefined) {
      validated.watchedSeconds = Math.max(
        0,
        Math.round(Number(data.watchedSeconds)),
      );

      // Cap watchedSeconds at video duration if duration is provided and valid
      if (context.lessonDuration && context.lessonDuration > 0) {
        validated.watchedSeconds = Math.min(
          validated.watchedSeconds,
          context.lessonDuration,
        );
      }
    }

    // Handle content type specific validation
    if (context.contentType === ContentType.VIDEO && context.lessonDuration) {
      this.validateVideoProgress(validated, context);
    } else if (context.contentType === ContentType.DOCUMENT) {
      this.validateDocumentProgress(validated, context);
    }

    // If manual completion is requested and we're not explicitly setting to false,
    // respect the user's intent
    if (context.isManualCompletion && data.isCompleted === true) {
      validated.isCompleted = true;

      // For videos, ensure we have a reasonable progress percentage
      if (
        context.contentType === ContentType.VIDEO &&
        validated.progressPercentage === undefined
      ) {
        validated.progressPercentage = 100;
      }
    }

    return validated;
  }

  /**
   * Validate video progress according to industry standards
   * @param validated - Validated progress data
   * @param context - Validation context
   */
  private validateVideoProgress(
    validated: UpdateLessonProgressRequest,
    context: ValidationContext,
  ): void {
    const { lessonDuration } = context;

    // Only perform threshold validation if not a manual completion request
    if (
      !context.isManualCompletion &&
      validated.isCompleted &&
      lessonDuration
    ) {
      // Calculate watch percentage based on watchedSeconds or existing + new
      let effectiveWatchedSeconds = validated.watchedSeconds || 0;

      // If we have existing progress, consider it in our calculation
      if (context.existingProgress?.watchedSeconds) {
        // If we're providing an increment, add it to existing
        if (validated.watchedSeconds) {
          effectiveWatchedSeconds += context.existingProgress.watchedSeconds;
        } else {
          // Otherwise use existing value
          effectiveWatchedSeconds = context.existingProgress.watchedSeconds;
        }
      }

      const watchPercentage = (effectiveWatchedSeconds / lessonDuration) * 100;

      // If threshold not met, prevent automatic completion
      if (watchPercentage < PROGRESS_THRESHOLD_PERCENTAGE) {
        validated.isCompleted = false;
        this.logger.warn(
          `Prevented automatic completion: watchedSeconds (${effectiveWatchedSeconds}) ` +
            `is less than required threshold (${PROGRESS_THRESHOLD_PERCENTAGE}%) of duration (${lessonDuration})`,
        );
      }
    }

    // If we're marking as completed and have watchedSeconds, ensure progressPercentage is updated
    if (
      validated.isCompleted &&
      validated.watchedSeconds !== undefined &&
      lessonDuration &&
      lessonDuration > 0
    ) {
      // Calculate progress percentage based on watched seconds
      const calculatedPercentage = Math.min(
        100,
        Math.round((validated.watchedSeconds / lessonDuration) * 100),
      );

      // Only update if higher than existing or not provided
      if (
        validated.progressPercentage === undefined ||
        calculatedPercentage > validated.progressPercentage
      ) {
        validated.progressPercentage = calculatedPercentage;
      }
    }
  }

  /**
   * Validate document progress
   * @param validated - Validated progress data
   * @param context - Validation context
   */
  private validateDocumentProgress(
    validated: UpdateLessonProgressRequest,
    _context: ValidationContext,
  ): void {
    // For documents, if marked as completed, ensure progressPercentage is 100
    if (validated.isCompleted) {
      validated.progressPercentage = 100;
    }

    // If progressPercentage is 100, mark as completed
    if (validated.progressPercentage === 100) {
      validated.isCompleted = true;
    }
  }

  /**
   * Prepare progress update data based on validated input
   * @param data - Validated progress data
   * @param isNew - Whether this is a new progress record
   * @param existingProgress - Existing progress data if available
   * @returns Update data for Prisma create or update operations
   */
  /**
   * Prepares the watched seconds data for progress update
   */
  private prepareWatchedSecondsUpdate(
    watchedSeconds: number,
    isNew: boolean,
    context?: Pick<ValidationContext, "lessonDuration" | "existingProgress">,
  ): { create: number; update: { value: number } | { increment: number } } {
    // Ensure watchedSeconds is a non-negative integer
    let safeWatchedSeconds = Math.max(0, Math.round(Number(watchedSeconds)));

    // If we have a duration in the context, cap the watchedSeconds
    if (context?.lessonDuration && context.lessonDuration > 0) {
      safeWatchedSeconds = Math.min(safeWatchedSeconds, context.lessonDuration);
    }

    // For new records, use the direct value
    if (isNew) {
      return {
        create: safeWatchedSeconds,
        update: { value: safeWatchedSeconds },
      };
    }

    // For updates with duration context, handle the increment logic
    if (context?.lessonDuration && context.lessonDuration > 0) {
      const currentWatched = context.existingProgress?.watchedSeconds || 0;
      const maxIncrement = Math.max(0, context.lessonDuration - currentWatched);
      const incrementValue = Math.min(safeWatchedSeconds, maxIncrement);

      return {
        create: safeWatchedSeconds,
        update: { increment: incrementValue },
      };
    }

    // Default case for updates without duration context
    return {
      create: safeWatchedSeconds,
      update: { increment: safeWatchedSeconds },
    };
  }

  /**
   * Handles completion status updates
   */
  private handleCompletionStatus(
    isCompleted: boolean,
    createData: Record<string, unknown>,
    updateData: Record<string, unknown>,
  ): void {
    createData.isCompleted = isCompleted;
    updateData.isCompleted = isCompleted;

    if (isCompleted) {
      const completionDate = new Date();
      createData.completedAt = completionDate;
      updateData.completedAt = completionDate;
    } else {
      createData.completedAt = null;
      updateData.completedAt = null;
    }
  }

  prepareProgressUpdateData(
    data: UpdateLessonProgressRequest,
    isNew = false,
    context?: Pick<ValidationContext, "lessonDuration" | "existingProgress">,
  ): { create: Record<string, unknown>; update: Record<string, unknown> } {
    const createData: Record<string, unknown> = {};
    const updateData: Record<string, unknown> = {};

    // Handle lastPositionSeconds
    if (data.lastPositionSeconds !== undefined) {
      createData.lastPositionSeconds = data.lastPositionSeconds;
      updateData.lastPositionSeconds = data.lastPositionSeconds;
    }

    // Handle timeSpentSeconds
    if (data.timeSpentSeconds !== undefined) {
      createData.timeSpentSeconds = data.timeSpentSeconds;
      updateData.timeSpentSeconds = { increment: data.timeSpentSeconds };
    }

    // Handle watchedSeconds
    if (data.watchedSeconds !== undefined) {
      const { create, update } = this.prepareWatchedSecondsUpdate(
        data.watchedSeconds,
        isNew,
        context,
      );
      createData.watchedSeconds = create;
      updateData.watchedSeconds = update;
    }

    // Handle progressPercentage
    if (data.progressPercentage !== undefined) {
      createData.progressPercentage = data.progressPercentage;
      updateData.progressPercentage = data.progressPercentage;
    }

    // Handle completion status
    if (data.isCompleted !== undefined) {
      this.handleCompletionStatus(data.isCompleted, createData, updateData);
    }

    return { create: createData, update: updateData };
  }
}
