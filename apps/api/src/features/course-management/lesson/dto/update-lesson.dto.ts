import { createZodDto } from "nestjs-zod";
import { baseCreateLessonSchema } from "./create-lesson.dto";

/**
 * DTO for updating a lesson
 */
export const UpdateLessonSchema = baseCreateLessonSchema
  .omit({
    chapterId: true,
  })
  .partial();

export class UpdateLessonDto extends createZodDto(UpdateLessonSchema) {}
