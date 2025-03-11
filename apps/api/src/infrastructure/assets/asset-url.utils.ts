/**
 * Utility functions for handling asset URLs
 */
import { AppConfigService } from "@/core/config/config.service";
import { Asset } from "@prisma/client";

/**
 * Configuration options for asset URL generation
 */
export interface AssetUrlOptions {
  readonly secure?: boolean;
  readonly download?: boolean;
  readonly expiry?: number;
}

/**
 * Configuration options for Mux video URL generation
 */
export interface MuxVideoUrlOptions {
  readonly thumbnailTime?: number;
  readonly width?: number;
  readonly height?: number;
  readonly fitMode?: "preserve" | "cover" | "crop" | "stretch";
}

/**
 * Generate a public URL for an asset using CloudFront
 * @param asset - The asset object or object key
 * @param configService - NestJS config service
 * @param options - URL generation options
 * @returns The public URL for the asset
 */
export function generateAssetUrl(
  asset: Partial<Asset> | string,
  configService: AppConfigService,
  options: AssetUrlOptions = {},
): string {
  const { secure = true, download = false } = options;

  // Get base URL from environment
  const cloudfrontUrl = configService.get("CLOUDFRONT_DISTRIBUTION_URL");

  if (!cloudfrontUrl) {
    throw new Error("CloudFront distribution URL is not configured");
  }

  // Get the object key from either an Asset object or string
  const objectKey = typeof asset === "string" ? asset : asset.objectKey;

  if (!objectKey) {
    return "";
  }

  // Build the complete URL
  const protocol = secure ? "https" : "http";
  const queryString = download ? "?download=true" : "";

  return `${protocol}://${cloudfrontUrl}/${encodeURIComponent(objectKey)}${queryString}`;
}

/**
 * Generate a thumbnail URL for a course
 * @param thumbnail - The thumbnail asset or null
 * @param configService - NestJS config service
 * @returns The thumbnail URL or empty string if no thumbnail
 */
export function getThumbnailUrl(
  thumbnail: Partial<Asset> | null | undefined,
  configService: AppConfigService,
): string {
  if (!thumbnail) {
    return "";
  }

  return generateAssetUrl(thumbnail, configService);
}
