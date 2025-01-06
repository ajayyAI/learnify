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

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const SUPPORTED_FILE_TYPES = [
  "video/mp4",
  "video/webm",
  "image/jpeg",
  "image/png",
  "image/gif",
  "application/pdf",
  "application/octet-stream",
  "application/x-mpegURL",
  "application/vnd.apple.mpegurl",
] as const;

// Enhanced Image Upload URL Schema
const ImageUploadUrlSchema = z.object({
  fileName: z
    .string()
    .min(1, "Filename is required")
    .regex(
      /^[a-zA-Z0-9-_]+\.(jpg|jpeg|png|gif|mp4|webm|pdf|m3u8|m3u)$/i,
      "Invalid file name or extension format",
    )
    .describe("Original filename with extension"), // e.g., 'example.png'

  fileType: z
    .enum(["image", "document", "video", "stream"])
    .describe("Type of the file (e.g., image, document, video, stream)"),

  fileSize: z
    .number()
    .int()
    .positive("File size must be a positive integer")
    .max(
      MAX_FILE_SIZE,
      `File size must not exceed ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    )
    .describe("Size of the file in bytes"), // e.g., 5242880 for 5MB

  contentType: z
    .enum(SUPPORTED_FILE_TYPES)
    .describe(`Allowed MIME types: ${SUPPORTED_FILE_TYPES.join(", ")}`), // e.g., "image/jpeg"
});

// Updated ImageUploadUrlDto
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
