import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { ContentType, Prisma } from "@prisma/client";

// Schema for content response
const ContentResponseSchema = z.object({
  id: z
    .string()
    .describe("Content ID"),

  title: z
    .string()
    .describe("Content title"),

  description: z
    .string()
    .describe("Content description"),

  type: z
    .nativeEnum(ContentType)
    .describe("Content type (VIDEO, DOCUMENT, QUIZ, or ASSIGNMENT)"),

  position: z
    .string()
    .describe("Content position within section"),

  isPreview: z
    .boolean()
    .describe("Whether content is available in preview"),

  isFree: z
    .boolean()
    .describe("Whether content is freely accessible"),

  content: z
    .union([
      z.string(),
      z.number(),
      z.boolean(),
      z.null(),
      z.array(z.any()),
      z.record(z.any())
    ])
    .describe("Content type-specific data"),

  sectionId: z
    .string()
    .describe("ID of the section this content belongs to"),

  createdAt: z
    .date()
    .describe("Content creation timestamp"),

  updatedAt: z
    .date()
    .describe("Content last update timestamp"),

  isPublished: z
    .boolean()
    .describe("Whether content is published"),
}).strict();

// Create DTO from schema
export class ContentResponseDto extends createZodDto(ContentResponseSchema) {
  content: Prisma.JsonValue;
}
