import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const UpdateModuleSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters long")
      .max(100, "Title cannot exceed 100 characters")
      .regex(
        /^[\w\s\-'.]+$/i,
        "Title can only contain letters, numbers, spaces, and basic punctuation",
      )
      .optional()
      .describe("Module title"),

    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters long")
      .max(1000, "Description cannot exceed 1000 characters")
      .optional()
      .nullable()
      .describe("Module description"),

     estimatedTimeMinutes: z
      .number()
      .int()
      .min(1, "Estimated time must be at least 1 minute")
      .max(1440, "Estimated time cannot exceed 24 hours (1440 minutes)")
      .optional()
      .describe("Estimated time to complete the module in minutes"), 
  })
  .strict();

export class UpdateModuleDto extends createZodDto(UpdateModuleSchema) {}
