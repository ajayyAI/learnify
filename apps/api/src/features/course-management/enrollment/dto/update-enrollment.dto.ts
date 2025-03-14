import { createZodDto } from "nestjs-zod";
import { CreateEnrollmentSchema } from "./create-enrollment.dto";

/**
 * Schema for updating an enrollment
 * All fields are optional for updates
 */
const UpdateEnrollmentSchema = CreateEnrollmentSchema.partial();

/**
 * DTO for updating an enrollment
 */
export class UpdateEnrollmentDto extends createZodDto(UpdateEnrollmentSchema) {}
