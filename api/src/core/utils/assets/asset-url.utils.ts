import { AppConfigService } from '@/core/config/config.service';
import { normalizeBaseDomain } from '@/core/utils';
import { Asset } from '@prisma/client';

/**
 * Configuration options for asset URL generation
 */
export interface AssetUrlOptions {
  readonly secure?: boolean;
  readonly download?: boolean;
  readonly expiry?: number;
}

/**
 * Generate a public URL for an asset using R2 custom domain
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
  const { download = false } = options;

  // Get base URL from environment (fallback to R2 direct URL if no custom domain)
  const publicDomain = configService.get('R2_PUBLIC_DOMAIN');
  const accountId = configService.get('CLOUDFLARE_ACCOUNT_ID');
  const publicBucket = configService.get('R2_PUBLIC_ASSET_BUCKET');

  let baseUrl: string;
  if (publicDomain) {
    baseUrl = normalizeBaseDomain(publicDomain);
  } else if (accountId && publicBucket) {
    baseUrl = `https://${publicBucket}.${accountId}.r2.cloudflarestorage.com`;
  } else {
    throw new Error('R2 public domain or account configuration is missing');
  }

  // Get the object key from either an Asset object or string
  const objectKey = typeof asset === 'string' ? asset : asset.objectKey;

  if (!objectKey) {
    return '';
  }

  const queryString = download ? '?download=true' : '';

  // Use encodeURI to preserve path separators but encode special characters
  return `${baseUrl}/${encodeURI(objectKey)}${queryString}`;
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
    return '';
  }

  return generateAssetUrl(thumbnail, configService);
}
