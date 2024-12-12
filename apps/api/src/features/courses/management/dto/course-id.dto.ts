import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const CourseIdSchema = z
  .object({
    id: z
      .string()
      .regex(/^c[a-z0-9]+$/, "Invalid course ID format")
      .min(20)
      .max(30)
      .describe("Course ID in CUID format"),
  })
  .strict();

export class CourseIdDto extends createZodDto(CourseIdSchema) {}
