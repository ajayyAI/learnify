import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const CategoryQuerySchema = z.object({
  skip: z
    .union([
      z.string().transform((val) => Number.parseInt(val, 10)),
      z.number(),
    ])
    .pipe(z.number().int().min(0))
    .optional()
    .default(0)
    .describe("Number of items to skip for pagination"),
  take: z
    .union([
      z.string().transform((val) => Number.parseInt(val, 10)),
      z.number(),
    ])
    .pipe(z.number().int().min(1))
    .optional()
    .default(10)
    .describe("Number of items to take for pagination"),
  orderByField: z
    .string()
    .optional()
    .default("createdAt")
    .describe("Field to order by"),
  orderByDirection: z
    .union([z.string(), z.enum(["asc", "desc"])])
    .pipe(OrderDirectionEnum)
    .optional()
    .default("desc")
    .describe("Direction of ordering"),
  parentId: z
    .string()
    .nullable()
    .optional()
    .describe("Filter by parent ID (use null for root categories)"),
  includeChildren: z
    .union([z.string().transform((val) => val === "true"), z.boolean()])
    .pipe(z.boolean())
    .optional()
    .default(false)
    .describe("Include children in the response"),
});

export class CategoryQueryDto extends createZodDto(CategoryQuerySchema) {}
