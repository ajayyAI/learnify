import { AssetStatus, AssetType } from "@prisma/client";
import { MuxTokens } from "../mux/mux.types";

export const SUPPORTED_FILE_TYPES = [
  "video/mp4",
  "video/webm",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type SupportedFileType = (typeof SUPPORTED_FILE_TYPES)[number];

export const VALID_FILE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "mp4",
  "webm",
] as const;
export type ValidFileExtension = (typeof VALID_FILE_EXTENSIONS)[number];

export const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export interface FileValidationRules {
  maxSize: number;
  acceptedTypes: SupportedFileType[];
  acceptedExtensions: ValidFileExtension[];
}

export const FILE_VALIDATION_RULES: Record<AssetPurpose, FileValidationRules> =
  {
    COURSE_THUMBNAIL: {
      maxSize: 5 * 1024 * 1024, // 5MB
      acceptedTypes: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
      ] as SupportedFileType[],
      acceptedExtensions: [
        "jpg",
        "jpeg",
        "png",
        "webp",
      ] as ValidFileExtension[],
    },
    COURSE_PREVIEW: {
      maxSize: 1024 * 1024 * 1024, // 1GB
      acceptedTypes: ["video/mp4", "video/webm"] as SupportedFileType[],
      acceptedExtensions: ["mp4", "webm"] as ValidFileExtension[],
    },
    COURSE_CHAPTER: {
      maxSize: MAX_FILE_SIZE,
      acceptedTypes: ["video/mp4", "video/webm"] as SupportedFileType[],
      acceptedExtensions: ["mp4", "webm"] as ValidFileExtension[],
    },
    USER_AVATAR: {
      maxSize: 2 * 1024 * 1024, // 2MB
      acceptedTypes: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
      ] as SupportedFileType[],
      acceptedExtensions: [
        "jpg",
        "jpeg",
        "png",
        "webp",
      ] as ValidFileExtension[],
    },
    USER_CONTENT: {
      maxSize: 10 * 1024 * 1024, // 10MB
      acceptedTypes: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ] as SupportedFileType[],
      acceptedExtensions: [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "gif",
      ] as ValidFileExtension[],
    },
  } as const;

export enum AssetPurpose {
  COURSE_THUMBNAIL = "COURSE_THUMBNAIL",
  COURSE_PREVIEW = "COURSE_PREVIEW",
  COURSE_CHAPTER = "COURSE_CHAPTER",
  USER_AVATAR = "USER_AVATAR",
  USER_CONTENT = "USER_CONTENT",
}

export interface UploadRequestBody {
  filename: string;
  contentType: SupportedFileType;
  fileSize: number;
  type: "VIDEO" | "IMAGE";
  purpose: AssetPurpose;
}

export interface AwsConfig {
  region: string;
  publicAssetBucket: string;
  privateAssetBucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  cloudFrontUrl: string;
  cloudFrontKeyPairId: string;
  cloudFrontPrivateKey: string;
  maxUploadSize: {
    video: number;
    image: number;
  };
}

export interface SignedUrlOptions {
  contentType: string;
  fileSize: number;
  fileType: string;
  fileName: string;
  metadata?: Record<string, string>;
}

export interface SignedUrlResponse {
  url: string;
  assetId: string;
}

export interface AssetUrlResponseDto {
  url: string;
  status: AssetStatus;
  type: AssetType;
  tokens?: MuxTokens;
}
