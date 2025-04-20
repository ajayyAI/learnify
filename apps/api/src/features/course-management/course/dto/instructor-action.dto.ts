import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const InstructorActionSchema = z.object({}).strict();

// Empty body – simply validates that the request is well‑formed.
export class InstructorActionDto extends createZodDto(InstructorActionSchema) {}
