import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const ReorderModuleSchema = z
  .object({
    moduleIds: z
      .array(z.number().int().positive("Module ID must be a positive number"))
      .min(1, "At least one module ID is required")
      .describe("Array of module IDs in desired order"),
  })
  .strict();

export class ReorderModuleDto extends createZodDto(ReorderModuleSchema) {}
