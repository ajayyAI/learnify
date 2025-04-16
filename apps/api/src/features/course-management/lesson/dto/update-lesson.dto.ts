import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import {
  DocumentContentDataSchema,
  baseCreateLessonSchema,
} from "./create-lesson.dto";

const baseUpdateLessonSchema = baseCreateLessonSchema
  .omit({
    chapterId: true,
  })
  .partial();

type UpdateLessonData = z.infer<typeof baseUpdateLessonSchema>;

export const UpdateLessonSchema = baseUpdateLessonSchema
  .refine(
    (data): data is UpdateLessonData => {
      // If changing to VIDEO type, content should not be provided
      if (data.contentType === ContentType.VIDEO && data.content) {
        return false;
      }

      // If changing to DOCUMENT type and content is provided, validate it
      if (data.contentType === ContentType.DOCUMENT && data.content) {
        try {
          const contentToValidate = { ...data.content };
          if (contentToValidate.lastUpdated === "") {
            contentToValidate.lastUpdated = undefined;
          }

          DocumentContentDataSchema.parse(contentToValidate);
          return true;
        } catch (_error) {
          return false;
        }
      }

      return true;
    },
    {
      message: "Content validation failed",
      path: ["content"],
    },
  )
  .superRefine((data, ctx) => {
    if (data.contentType === ContentType.VIDEO && data.content) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Content should not be provided for VIDEO type lessons",
        path: ["content"],
      });
    }
  });

export class UpdateLessonDto extends createZodDto(UpdateLessonSchema) {}
