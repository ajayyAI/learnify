import { AssetStatus, AssetType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import {
  AssetPurpose,
  FILE_VALIDATION_RULES,
  SUPPORTED_FILE_TYPES,
  SupportedFileType,
  VALID_FILE_EXTENSIONS,
} from "../media.types";

// Define the valid file extension type based on VALID_FILE_EXTENSIONS
type ValidExtension = (typeof VALID_FILE_EXTENSIONS)[number];

// Filename validation helper
const VALID_FILENAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9-_. ]+$/;

// Upload Request Schema with fixed type validation
const UploadRequestSchema = z
  .object({
    filename: z
      .string()
      .min(1, "Filename is required")
      .max(255, "Filename is too long")
      .transform((val) => val.trim())
      .refine(
        (val) => VALID_FILENAME_REGEX.test(val),
        "Filename can only contain letters, numbers, hyphens, underscores, and spaces",
      )
      .refine(
        (val) => {
          const ext = val.split(".").pop()?.toLowerCase();
          return ext && VALID_FILE_EXTENSIONS.includes(ext as ValidExtension);
        },
        `File extension must be one of: ${VALID_FILE_EXTENSIONS.join(", ")}`,
      ),
    contentType: z
      .enum(SUPPORTED_FILE_TYPES)
      .describe(`Allowed MIME types: ${SUPPORTED_FILE_TYPES.join(", ")}`),
    fileSize: z.number().int().positive("File size must be a positive integer"),
    type: z.nativeEnum(AssetType).describe("Type of the file (VIDEO or IMAGE)"),
    purpose: z.nativeEnum(AssetPurpose).describe("Purpose of the upload"),
  })
  .superRefine((data, ctx) => {
    // File size validation
    const rules = FILE_VALIDATION_RULES[data.purpose];
    const maxSize = rules.maxSize;

    if (data.fileSize > maxSize) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `File size must not exceed ${maxSize / 1024 / 1024}MB for ${data.purpose}`,
        path: ["fileSize"],
      });
    }

    // Content type validation
    if (!rules.acceptedTypes.includes(data.contentType as SupportedFileType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid content type for ${data.purpose}. Allowed types: ${rules.acceptedTypes.join(", ")}`,
        path: ["contentType"],
      });
    }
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

// Asset URL Response Schema
const AssetUrlResponseSchema = z.object({
  url: z.string().url().describe("Signed URL for accessing the asset"),
});

export class AssetUrlResponseDto extends createZodDto(AssetUrlResponseSchema) {}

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
