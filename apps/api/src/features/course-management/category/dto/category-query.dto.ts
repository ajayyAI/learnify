import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const allowedCategoryOrderFields = [
  "id",
  "name",
  "createdAt",
  "updatedAt",
] as const;

const emptyStringToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const CategoryQuerySchema = z.object({
  skip: z
    .preprocess((val) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (trimmed === "") return undefined;
        const parsed = Number.parseInt(trimmed, 10);
        return Number.isNaN(parsed) ? undefined : parsed;
      }
      return val;
    }, z.number().int().min(0).default(0))
    .optional()
    .describe("Number of items to skip for pagination"),
  take: z
    .preprocess((val) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (trimmed === "") return undefined;
        const parsed = Number.parseInt(trimmed, 10);
        return Number.isNaN(parsed) ? undefined : parsed;
      }
      return val;
    }, z.number().int().min(1).default(10))
    .optional()
    .describe("Number of items to take for pagination"),
  orderByField: z
    .preprocess(
      emptyStringToUndefined,
      z.enum(allowedCategoryOrderFields).default("createdAt"),
    )
    .describe("Field to order by"),
  orderByDirection: z
    .preprocess(
      emptyStringToUndefined,
      z.union([z.string(), z.enum(["asc", "desc"])]),
    )
    .pipe(OrderDirectionEnum)
    .optional()
    .default("desc")
    .describe("Direction of ordering"),
  parentId: z
    .preprocess(emptyStringToUndefined, z.string().nullable().optional())
    .describe("Filter by parent ID (use null for root categories)"),
  includeChildren: z
    .preprocess(
      (val) => (typeof val === "string" ? val === "true" : val),
      z.boolean().default(false),
    )
    .optional()
    .describe("Include children in the response"),
});

export class CategoryQueryDto extends createZodDto(CategoryQuerySchema) {}
