import { CourseLevel, PublishStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const allowedCourseOrderFields = [
  "id",
  "createdAt",
  "updatedAt",
  "title",
  "price",
  "salePrice",
] as const;

const emptyStringToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

export const CourseQuerySchema = z.object({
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
      z.enum(allowedCourseOrderFields).default("createdAt"),
    )
    .describe("Field to order by"),
  orderByDirection: OrderDirectionEnum.optional()
    .default("desc")
    .describe("Direction of ordering"),
  categoryId: z
    .preprocess(emptyStringToUndefined, z.string().optional())
    .describe("Filter by category ID"),
  creatorId: z
    .preprocess(emptyStringToUndefined, z.string().optional())
    .describe("Filter by creator ID"),
  level: z
    .preprocess(emptyStringToUndefined, z.nativeEnum(CourseLevel).optional())
    .describe("Filter by course level"),
  status: z
    .preprocess(emptyStringToUndefined, z.nativeEnum(PublishStatus).optional())
    .describe("Filter by publish status"),
  searchTerm: z
    .preprocess((val) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed === "" ? undefined : trimmed;
      }
      return val;
    }, z.string().optional())
    .describe("Search term for course title or description"),
  includeRelations: z
    .preprocess(
      (val) => (typeof val === "string" ? val === "true" : val),
      z.boolean().default(false),
    )
    .optional()
    .describe("Include course relations"),
});

export class CourseQueryDto extends createZodDto(CourseQuerySchema) {}
