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
 * Generate a Mux video playback URL
 * @param asset - The video asset
 * @param options - URL generation options
 * @returns The Mux playback URL or empty string if no playback ID
 */
export function generateMuxVideoUrl(
  asset: Partial<Asset> | null | undefined,
  _options: MuxVideoUrlOptions = {},
): string {
  if (!asset?.muxPlaybackId) {
    return "";
  }

  // Mux uses a standard domain for playback with the playback ID
  return `https://stream.mux.com/${asset.muxPlaybackId}.m3u8`;
}

/**
 * Generate a Mux video thumbnail URL
 * @param asset - The video asset
 * @param options - Thumbnail options
 * @returns The Mux thumbnail URL or empty string if no playback ID
 */
export function generateMuxThumbnailUrl(
  asset: Partial<Asset> | null | undefined,
  options: MuxVideoUrlOptions = {},
): string {
  if (!asset?.muxPlaybackId) {
    return "";
  }

  const { thumbnailTime = 1, width, height, fitMode = "cover" } = options;

  let url = `https://image.mux.com/${asset.muxPlaybackId}/thumbnail.jpg?time=${thumbnailTime}`;

  if (width) url += `&width=${width}`;
  if (height) url += `&height=${height}`;
  if (fitMode) url += `&fit_mode=${fitMode}`;

  return url;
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

/**
 * Generate a URL for a promo video
 * This function handles both S3-stored videos and Mux-processed videos
 * @param promoVideo - The promo video asset or null
 * @param configService - NestJS config service
 * @returns Object containing video URLs or empty object if no video
 */
export function getPromoVideoUrls(
  promoVideo: Partial<Asset> | null | undefined,
  configService: AppConfigService,
): {
  playbackUrl: string;
  thumbnailUrl: string;
} {
  if (!promoVideo) {
    return {
      playbackUrl: "",
      thumbnailUrl: "",
    };
  }

  // If it's a Mux-processed video, use Mux URLs
  if (promoVideo.muxPlaybackId) {
    return {
      playbackUrl: generateMuxVideoUrl(promoVideo),
      thumbnailUrl: generateMuxThumbnailUrl(promoVideo),
    };
  }

  // For other video types stored in S3, use CloudFront
  return {
    playbackUrl: generateAssetUrl(promoVideo, configService),
    thumbnailUrl: "", // No thumbnail URL for direct S3 videos unless manually created
  };
}
