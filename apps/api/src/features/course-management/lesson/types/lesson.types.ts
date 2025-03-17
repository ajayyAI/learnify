import { Lesson } from "@prisma/client";

/**
 * Interface for the response when reordering lessons
 */
export interface ReorderLessonsResult {
  /** The updated lessons with their new display orders */
  readonly updatedLessons: Lesson[];
  /** The total number of affected lessons */
  readonly count: number;
}

/**
 * Interface for the display order bounds in a chapter
 */
export interface DisplayOrderBounds {
  /** The minimum display order value */
  readonly min: number;
  /** The maximum display order value */
  readonly max: number;
}
