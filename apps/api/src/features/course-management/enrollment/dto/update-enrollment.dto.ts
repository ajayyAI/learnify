import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { CreateEnrollmentSchema } from "./create-enrollment.dto";

/**
 * Schema for updating an enrollment
 * All fields are optional for updates
 */
const UpdateEnrollmentSchema = CreateEnrollmentSchema.extend({
  lastLessonId: z
    .string()
    .trim()
    .optional()
    .describe("ID of the last accessed lesson"),
}).partial();

/**
 * DTO for updating an enrollment
 */
export class UpdateEnrollmentDto extends createZodDto(UpdateEnrollmentSchema) {}
