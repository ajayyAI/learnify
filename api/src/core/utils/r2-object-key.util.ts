// Standard pattern for parsing R2 object keys: version/entity_type/year/month/entity_id/asset_type/filename
const R2_OBJECT_KEY_PATTERN =
  /^([^/]+)\/([^/]+)\/(\d{4})\/(\d{2})\/([^/]+)\/([^/]+)\/(.+)$/;

export interface ObjectKeyConfig {
  version: string;
  entityType: 'courses' | 'lessons' | 'users' | 'certificates';
  entityId: string;
  assetType: string;
  filename: string;
  date?: Date;
}

export interface ParsedObjectKey {
  version: string;
  entityType: string;
  year: string;
  month: string;
  entityId: string;
  assetType: string;
  filename: string;
  fullPath: string;
}

/**
 * Generate standardized R2 object key
 */
export function generateR2ObjectKey(config: ObjectKeyConfig): string {
  const {
    version,
    entityType,
    entityId,
    assetType,
    filename,
    date = new Date(),
  } = config;

  // Create date partition (YYYY/MM format for optimal R2 performance)
  const year = date.getFullYear().toString();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const datePartition = `${year}/${month}`;

  // Sanitize filename to ensure R2 compatibility
  const sanitizedFilename = sanitizeFilename(filename);

  // Build the complete object key
  const objectKey = [
    version,
    entityType,
    datePartition,
    entityId,
    assetType,
    sanitizedFilename,
  ].join('/');

  return objectKey;
}

/**
 * Parse an R2 object key back into its components
 */
export function parseR2ObjectKey(objectKey: string): ParsedObjectKey | null {
  // Standard pattern: version/entity_type/year/month/entity_id/asset_type/filename
  const match = objectKey.match(R2_OBJECT_KEY_PATTERN);

  if (!match) {
    return null;
  }

  return {
    version: match[1],
    entityType: match[2],
    year: match[3],
    month: match[4],
    entityId: match[5],
    assetType: match[6],
    filename: match[7],
    fullPath: objectKey,
  };
}

/**
 * Sanitize filename for R2 compatibility
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) {
    return 'untitled';
  }

  // Remove or replace problematic characters
  let sanitized = filename
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace special chars with underscores
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
    .toLowerCase();

  // Ensure filename is not empty after sanitization
  if (!sanitized) {
    sanitized = 'file';
  }

  // Limit filename length (R2 has 1024 char limit for keys, but shorter is better)
  const maxLength = 100;
  if (sanitized.length > maxLength) {
    const extension = getFileExtension(sanitized);
    const nameWithoutExt = sanitized.substring(
      0,
      sanitized.lastIndexOf('.') || sanitized.length,
    );
    const truncatedName = nameWithoutExt.substring(
      0,
      maxLength - extension.length - 1,
    );
    sanitized = extension ? `${truncatedName}.${extension}` : truncatedName;
  }

  return sanitized;
}

/**
 * Get file extension from filename
 */
function getFileExtension(filename: string): string {
  const lastDotIndex = filename.lastIndexOf('.');
  return lastDotIndex > 0 ? filename.substring(lastDotIndex + 1) : '';
}

/**
 * Generate object key for course assets
 */
export function generateCourseAssetKey(
  courseId: string,
  assetType: 'thumbnails' | 'promo-videos',
  filename: string,
): string {
  return generateR2ObjectKey({
    version: 'v1',
    entityType: 'courses',
    entityId: courseId,
    assetType,
    filename,
  });
}

/**
 * Generate object key for lesson assets
 */
export function generateLessonAssetKey(
  lessonId: string,
  assetType: 'videos' | 'resources',
  filename: string,
): string {
  return generateR2ObjectKey({
    version: 'v1',
    entityType: 'lessons',
    entityId: lessonId,
    assetType,
    filename,
  });
}

/**
 * Generate object key for user assets
 */
export function generateUserAssetKey(
  userId: string,
  assetType: 'avatars',
  filename: string,
): string {
  return generateR2ObjectKey({
    version: 'v1',
    entityType: 'users',
    entityId: userId,
    assetType,
    filename,
  });
}

/**
 * Generate object key for certificates
 */
export function generateCertificateKey(
  certificateId: string,
  filename: string,
): string {
  return generateR2ObjectKey({
    version: 'v1',
    entityType: 'certificates',
    entityId: certificateId,
    assetType: 'pdfs',
    filename,
  });
}

/**
 * Get R2 prefix for querying assets by type and date
 */
export function getR2QueryPrefix(
  entityType: 'courses' | 'lessons' | 'users' | 'certificates',
  year?: string,
  month?: string,
): string {
  const parts = ['v1', entityType];

  if (year) {
    parts.push(year);
    if (month) {
      parts.push(month.padStart(2, '0'));
    }
  }

  return `${parts.join('/')}/`;
}

/**
 * Extract entity ID from object key
 */
export function extractEntityId(objectKey: string): string | null {
  const parsed = parseR2ObjectKey(objectKey);
  return parsed?.entityId || null;
}

/**
 * Check if object key follows the standard format
 */
export function isStandardObjectKey(objectKey: string): boolean {
  return parseR2ObjectKey(objectKey) !== null;
}

/**
 * Migrate legacy object key to standard format
 */
export function migrateLegacyKey(
  legacyKey: string,
  entityType: 'courses' | 'lessons' | 'users' | 'certificates',
  entityId: string,
  assetType: string,
): string {
  // Extract filename from legacy key
  const filename = legacyKey.split('/').pop() || 'migrated-file';

  return generateR2ObjectKey({
    version: 'v1',
    entityType,
    entityId,
    assetType,
    filename,
  });
}
