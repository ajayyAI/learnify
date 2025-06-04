import { AssetType } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const assetTypeMap: Record<AssetType, string> = {
  [AssetType.IMAGE]: 'images',
  [AssetType.VIDEO]: 'videos',
  [AssetType.DOCUMENT]: 'documents',
  [AssetType.AUDIO]: 'audio',
  [AssetType.OTHER]: 'other',
};

const TRAILING_PUNCTUATION_REGEX = /[._-]+$/;
const OBJECT_KEY_PATTERN_REGEX =
  /^assets\/([^/]+)\/([^/]+)\/([^/]+)\/([0-9a-fA-F-]+)\/(.+)$/;

const MAX_FILENAME_LENGTH = 100;
const DEFAULT_SANITIZED_FILENAME = 'file';
const DEFAULT_EMPTY_FILENAME = 'untitled';

type EntityType = 'course' | 'lesson' | 'user' | 'lesson_resource';
type PurposeMap = {
  course: 'thumbnail' | 'promo-video';
  lesson: 'content';
  lesson_resource: 'attachment';
  user: 'avatar';
};

export interface ObjectKeyOptions<T extends EntityType> {
  assetType: AssetType;
  entityType: T;
  purpose: PurposeMap[T];
  entityId: string;
  originalFileName: string;
}

export interface ExtractedObjectKeyData {
  assetTypePlural: string;
  entityTypePlural: string;
  purpose: string;
  pathUUID: string;
  sanitizedFileName: string;
}

export function sanitizeFileName(fileName: string): string {
  if (!fileName) {
    return DEFAULT_EMPTY_FILENAME;
  }

  const cleaned = fileName
    .replace(/[\s]+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');

  let truncated =
    cleaned.length > MAX_FILENAME_LENGTH
      ? cleaned.substring(0, MAX_FILENAME_LENGTH)
      : cleaned;

  truncated = truncated.replace(TRAILING_PUNCTUATION_REGEX, '');

  if (!truncated) {
    return DEFAULT_SANITIZED_FILENAME;
  }

  return truncated;
}

export function generateObjectKey<T extends EntityType>(
  options: ObjectKeyOptions<T>,
): string {
  const { assetType, entityType, purpose, originalFileName } = options;

  const assetTypePlural =
    assetTypeMap[assetType] || assetTypeMap[AssetType.OTHER];
  const entityTypePlural = `${entityType}s`;
  const pathUUID = uuidv4();
  const sanitized = sanitizeFileName(originalFileName);

  const key = `assets/${assetTypePlural}/${entityTypePlural}/${purpose}/${pathUUID}/${sanitized}`;

  return key;
}

export function extractDataFromKey(
  objectKey: string,
): ExtractedObjectKeyData | null {
  const match = objectKey.match(OBJECT_KEY_PATTERN_REGEX);

  if (!match) {
    return null;
  }

  return {
    assetTypePlural: match[1],
    entityTypePlural: match[2],
    purpose: match[3],
    pathUUID: match[4],
    sanitizedFileName: match[5],
  };
}
