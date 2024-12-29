import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const UpdateCourseInstructorSchema = z.object({
  instructorId: z
    .string()
    .trim()
    .min(1, "Instructor ID cannot be empty")
    .describe("New instructor ID for the course"),
});

export class UpdateCourseInstructorDto extends createZodDto(
  UpdateCourseInstructorSchema,
) {}
