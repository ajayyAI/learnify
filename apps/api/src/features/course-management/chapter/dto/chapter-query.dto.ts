import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const allowedChapterOrderFields = [
  "id",
  "courseId",
  "title",
  "description",
  "displayOrder",
  "createdAt",
  "updatedAt",
] as const;

const emptyStringToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

export const ChapterQuerySchema = z
  .object({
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
        z.enum(allowedChapterOrderFields).default("displayOrder"),
      )
      .describe("Field to order by (e.g., 'displayOrder', 'createdAt')"),
    orderByDirection: OrderDirectionEnum.optional()
      .default("asc")
      .describe("Direction of ordering"),
    courseId: z
      .preprocess(emptyStringToUndefined, z.string().optional())
      .describe("Filter chapters by course ID"),
    includeLessons: z
      .preprocess(
        (val) => (typeof val === "string" ? val === "true" : val),
        z.boolean().default(false),
      )
      .optional()
      .describe("Include lessons in the response"),
  })
  .strict();

export class ChapterQueryDto extends createZodDto(ChapterQuerySchema) {}
