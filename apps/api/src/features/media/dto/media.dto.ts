import { AssetStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB
const SUPPORTED_FILE_TYPES = [
  "video/mp4",
  "video/webm",
  "image/jpeg",
  "image/png",
  "image/gif",
] as const;

// Upload Request Schema
const UploadRequestSchema = z.object({
  filename: z
    .string()
    .min(1, "Filename is required")
    .regex(
      /^[a-zA-Z0-9-_]+\.(jpg|jpeg|png|gif|mp4|webm|pdf|m3u8|m3u)$/i,
      "Invalid file name or extension format",
    )
    .describe("Original filename with extension"),
  contentType: z
    .enum(SUPPORTED_FILE_TYPES)
    .describe(`Allowed MIME types: ${SUPPORTED_FILE_TYPES.join(", ")}`),
  fileSize: z
    .number()
    .int()
    .positive("File size must be a positive integer")
    .max(
      MAX_FILE_SIZE,
      `File size must not exceed ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    ),
  type: z
    .enum(["VIDEO", "IMAGE"])
    .describe("Type of the file (VIDEO or IMAGE)"),
  purpose: z
    .enum([
      "COURSE_THUMBNAIL",
      "COURSE_PREVIEW",
      "COURSE_CHAPTER",
      "USER_AVATAR",
      "USER_CONTENT",
    ])
    .describe("Purpose of the upload"),
});

export class UploadRequestDto extends createZodDto(UploadRequestSchema) {}

// Upload Response Schema
const UploadResponseSchema = z.object({
  url: z.string().url().describe("Pre-signed URL for uploading the file"),
  assetId: z.string().describe("Unique identifier for the uploaded asset"),
});

export class UploadResponseDto extends createZodDto(UploadResponseSchema) {}

// Asset Response Schema
const AssetResponseSchema = z.object({
  assetId: z.string().describe("Unique identifier for the asset"),
});

export class AssetResponseDto extends createZodDto(AssetResponseSchema) {}

// Course Video Upload Schema
const CourseVideoUploadSchema = z
  .object({
    courseId: z
      .string()
      .uuid("Invalid course ID format")
      .describe("UUID of the course"),
    chapterId: z
      .string()
      .uuid("Invalid chapter ID format")
      .optional()
      .describe("UUID of the chapter (optional for preview videos)"),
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
  .refine((data) => data.isCoursePreview || data.chapterId, {
    message: "chapterId is required for chapter videos",
    path: ["chapterId"],
  });

export class CourseVideoUploadDto extends createZodDto(
  CourseVideoUploadSchema,
) {}

// Create Video Asset Schema
const CreateVideoAssetSchema = z.object({
  url: z.string().url("Invalid URL format").describe("URL of the video file"),
  isPublic: z
    .boolean()
    .default(false)
    .describe("Whether the video is publicly accessible"),
});

export class CreateVideoAssetDto extends createZodDto(CreateVideoAssetSchema) {}

// Create Asset Response Schema
const CreateAssetResponseSchema = z.object({
  assetId: z.string().describe("Unique identifier for the Mux asset"),
  status: z
    .nativeEnum(AssetStatus)
    .describe("Current status of the asset processing"),
  playbackId: z.string().describe("Unique identifier for playing the video"),
  streamingUrl: z
    .string()
    .url()
    .describe("Complete URL for streaming the video"),
  thumbnailUrl: z.string().url().describe("Complete URL for thumbnail"),
  tokens: z
    .union([
      z.object({
        playback: z.object({
          token: z.string(),
          exp: z.number(),
        }),
        thumbnail: z.object({
          token: z.string(),
          exp: z.number(),
        }),
      }),
      z.null(),
    ])
    .describe("Playback and thumbnail tokens, or null for public videos"),
});

export class CreateAssetResponseDto extends createZodDto(
  CreateAssetResponseSchema,
) {}

// Playback Token Schema
const PlaybackTokenSchema = z.object({
  expiresIn: z
    .string()
    .optional()
    .describe("Token expiration time (e.g., '1h', '2d')"),
});

export class PlaybackTokenDto extends createZodDto(PlaybackTokenSchema) {}

// Asset Details Schema
const AssetDetailsSchema = z.object({
  id: z.string().describe("Unique identifier for the asset"),
  status: z
    .nativeEnum(AssetStatus)
    .describe("Current status of the asset processing"),
  muxAssetId: z.string().describe("Unique identifier for the Mux asset"),
  muxPlaybackId: z.string().describe("Unique identifier for playing the video"),
  duration: z.number().describe("Duration of the video"),
  streamingUrl: z
    .string()
    .url()
    .describe("Complete URL for streaming the video"),
  thumbnailUrl: z.string().url().describe("Complete URL for thumbnail"),
  tokens: z
    .object({
      playback: z.object({
        token: z.string(),
        exp: z.number(),
      }),
      thumbnail: z.object({
        token: z.string(),
        exp: z.number(),
      }),
    })
    .describe("Playback and thumbnail tokens"),
});

export class AssetDetailsDto extends createZodDto(AssetDetailsSchema) {}
