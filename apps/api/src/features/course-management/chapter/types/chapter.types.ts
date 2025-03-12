import { CourseChapter } from "@prisma/client";

/**
 * Interface for the response when reordering chapters
 */
export interface ReorderChaptersResult {
  /** The updated chapters with their new display orders */
  readonly updatedChapters: CourseChapter[];
  /** The total number of affected chapters */
  readonly count: number;
}

/**
 * Interface for the display order bounds in a course
 */
export interface DisplayOrderBounds {
  /** The minimum display order value */
  readonly min: number;
  /** The maximum display order value */
  readonly max: number;
}
