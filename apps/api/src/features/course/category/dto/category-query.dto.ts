import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const OrderBySchema = z.object({
  field: z.string().describe("Field to order by"),
  direction: OrderDirectionEnum.describe("Direction of ordering"),
});

const CategoryQuerySchema = z.object({
  skip: z
    .number()
    .int()
    .min(0)
    .optional()
    .default(0)
    .describe("Number of items to skip for pagination"),
  take: z
    .number()
    .int()
    .min(1)
    .optional()
    .default(10)
    .describe("Number of items to take for pagination"),
  orderBy: OrderBySchema.optional().describe("Ordering criteria"),
  parentId: z
    .string()
    .nullable()
    .optional()
    .describe("Filter by parent ID (use null for root categories)"),
  includeChildren: z
    .boolean()
    .optional()
    .default(false)
    .describe("Include children in the response"),
});

export class CategoryQueryDto extends createZodDto(CategoryQuerySchema) {}
