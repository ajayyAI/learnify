import { VideoAssetStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Token schemas
const MuxTokenResponseSchema = z.object({
  token: z.string(),
  exp: z.number(),
});

const MuxTokensSchema = z.object({
  playback: MuxTokenResponseSchema,
  thumbnail: MuxTokenResponseSchema,
});

// Image Upload URL DTO
const ImageUploadUrlSchema = z.object({
  key: z
    .string()
    .min(1, "Filename is required")
    .regex(
      /^[a-zA-Z0-9-_]+\.(jpg|jpeg|png|gif)$/i,
      "Invalid image filename format",
    )
    .describe("Original filename with extension"),
  contentType: z
    .enum(["image/jpeg", "image/png", "image/gif"])
    .describe("Image content type"),
});

export class ImageUploadUrlDto extends createZodDto(ImageUploadUrlSchema) {}

// Create Video Asset DTO
const CreateVideoAssetSchema = z.object({
  url: z
    .string()
    .url("Invalid URL format")
    .describe("URL of the video file to create asset from"),
  isPublic: z
    .boolean()
    .default(false)
    .describe("Whether the video should be publicly accessible"),
});

export class CreateVideoAssetDto extends createZodDto(CreateVideoAssetSchema) {}

// Create Asset Response DTO
const CreateAssetResponseSchema = z.object({
  assetId: z.string().describe("Unique identifier for the Mux asset"),
  status: z
    .nativeEnum(VideoAssetStatus)
    .describe("Current status of the asset processing"),
  playbackId: z.string().describe("Unique identifier for playing the video"),
  streamingUrl: z
    .string()
    .url()
    .describe("Complete URL for streaming the video"),
  thumbnailUrl: z.string().url().describe("Complete URL for thumbnail"),
  tokens: z
    .union([MuxTokensSchema, z.null()])
    .describe(
      "Playback and thumbnail tokens for signed videos, null for public videos",
    ),
});

export class CreateAssetResponseDto extends createZodDto(
  CreateAssetResponseSchema,
) {}

// Playback Token DTO
const PlaybackTokenSchema = z.object({
  expiresIn: z
    .string()
    .optional()
    .describe("Token expiration time (e.g., '1h', '2d')"),
});

export class PlaybackTokenDto extends createZodDto(PlaybackTokenSchema) {}

// Asset Details DTO
const AssetDetailsSchema = z.object({
  id: z.string().describe("Unique identifier for the asset"),
  status: z
    .nativeEnum(VideoAssetStatus)
    .describe("Current status of the asset processing"),
  muxAssetId: z.string().describe("Unique identifier for the Mux asset"),
  muxPlaybackId: z.string().describe("Unique identifier for playing the video"),
  duration: z.number().describe("Duration of the video"),
  streamingUrl: z
    .string()
    .url()
    .describe("Complete URL for streaming the video"),
  thumbnailUrl: z.string().url().describe("Complete URL for thumbnail"),
  tokens: MuxTokensSchema.describe("Playback and thumbnail tokens"),
});

export class AssetDetailsDto extends createZodDto(AssetDetailsSchema) {}

// Course Video Upload DTO
const CourseVideoUploadSchema = z
  .object({
    courseId: z
      .string()
      .uuid("Invalid course ID format")
      .describe("UUID of the course this video belongs to"),
    chapterId: z
      .string()
      .uuid("Invalid chapter ID format")
      .optional()
      .describe(
        "UUID of the chapter this video belongs to (required for non-preview videos)",
      ),
    isCoursePreview: z
      .boolean()
      .default(false)
      .describe("Whether this is a course preview video"),
    filename: z
      .string()
      .min(1, "Filename is required")
      .regex(
        /^[a-zA-Z0-9-_]+$/,
        "Filename can only contain letters, numbers, hyphens, and underscores",
      )
      .describe("Original filename without extension"),
    contentType: z
      .enum(["video/mp4", "video/quicktime", "video/x-msvideo"])
      .default("video/mp4")
      .describe("Video content type (mp4, mov, or avi)"),
  })
  .refine(
    (data) => {
      if (!(data.isCoursePreview || data.chapterId)) {
        return false;
      }
      return true;
    },
    {
      message: "chapterId is required for chapter videos",
      path: ["chapterId"],
    },
  );

export class CourseVideoUploadDto extends createZodDto(
  CourseVideoUploadSchema,
) {}
