import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

const allowedOrderFields = [
  "id",
  "chapterId",
  "title",
  "description",
  "contentType",
  "displayOrder",
  "status",
  "isFreePreview",
  "durationSeconds",
  "mediaAssetId",
  "quizId",
  "assignmentId",
  "createdAt",
  "updatedAt",
  "publishedAt",
] as const;

const emptyStringToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

export const LessonQuerySchema = z
  .object({
    skip: z
      .union([
        z.string().transform((val) => {
          const trimmed = val.trim();
          if (trimmed === "") return undefined;
          const num = Number.parseInt(trimmed, 10);
          return Number.isNaN(num) ? undefined : num;
        }),
        z.number(),
      ])
      .optional()
      .default(0)
      .refine((val) => Number.isInteger(val) && val >= 0, {
        message: "Skip must be a non-negative integer",
      })
      .describe("Number of items to skip for pagination"),
    take: z
      .union([
        z.string().transform((val) => {
          const trimmed = val.trim();
          if (trimmed === "") return undefined;
          const num = Number.parseInt(trimmed, 10);
          return Number.isNaN(num) ? undefined : num;
        }),
        z.number(),
      ])
      .optional()
      .default(10)
      .refine((val) => Number.isInteger(val) && val >= 1, {
        message: "Take must be a positive integer",
      })
      .describe("Number of items to take for pagination"),
    orderByField: z
      .preprocess(
        emptyStringToUndefined,
        z.enum(allowedOrderFields).default("displayOrder"),
      )
      .describe("Field to order by (e.g., 'displayOrder', 'createdAt')"),
    orderByDirection: OrderDirectionEnum.optional()
      .default("asc")
      .describe("Direction of ordering"),
    chapterId: z
      .preprocess(emptyStringToUndefined, z.string().optional())
      .describe("Filter lessons by chapter ID"),
    contentType: z
      .preprocess(emptyStringToUndefined, z.nativeEnum(ContentType).optional())
      .describe("Filter lessons by content type"),
    isFreePreview: z
      .union([z.string().transform((val) => val === "true"), z.boolean()])
      .pipe(z.boolean())
      .optional()
      .describe("Filter lessons by free preview status"),
    includeContent: z
      .union([z.string().transform((val) => val === "true"), z.boolean()])
      .pipe(z.boolean())
      .optional()
      .default(false)
      .describe("Include full content in the response"),
    includeResources: z
      .union([z.string().transform((val) => val === "true"), z.boolean()])
      .pipe(z.boolean())
      .optional()
      .default(false)
      .describe("Include lesson resources in the response"),
  })
  .strict();

export class LessonQueryDto extends createZodDto(LessonQuerySchema) {}
