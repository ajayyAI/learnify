/**
 * Utility functions for handling BigInt serialization in JSON responses
 */

/**
 * Transforms BigInt values to strings for JSON serialization
 * @param obj - Object that may contain BigInt values
 * @returns Object with BigInt values converted to strings
 */
export function serializeBigInt<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'bigint') {
    return String(obj) as T;
  }

  if (Array.isArray(obj)) {
    return obj.map(serializeBigInt) as T;
  }

  if (typeof obj === 'object') {
    const serialized = {} as T;
    for (const [key, value] of Object.entries(obj)) {
      // biome-ignore  lint/suspicious/noExplicitAny: no
      (serialized as any)[key] = serializeBigInt(value);
    }
    return serialized;
  }

  return obj;
}

/**
 * Custom JSON.stringify replacer function for BigInt values
 * @param key - Property key
 * @param value - Property value
 * @returns Serialized value
 */
// biome-ignore  lint/suspicious/noExplicitAny: no
export function bigIntReplacer(_key: string, value: any): any {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value;
}

/**
 * Safe JSON stringify that handles BigInt values
 * @param obj - Object to stringify
 * @returns JSON string
 */
// biome-ignore  lint/suspicious/noExplicitAny: no
export function safeStringify(obj: any): string {
  return JSON.stringify(obj, bigIntReplacer);
}

/**
 * Transform asset data to ensure BigInt fields are properly serialized
 * @param asset - Asset object that may contain BigInt fields
 * @returns Asset with serialized BigInt fields
 */
// biome-ignore  lint/suspicious/noExplicitAny: no
export function serializeAsset(asset: any): any {
  if (!asset) return asset;

  return {
    ...asset,
    fileSizeBytes: asset.fileSizeBytes
      ? String(asset.fileSizeBytes)
      : undefined,
  };
}

/**
 * Transform course data to ensure all BigInt fields are properly serialized
 * @param course - Course object that may contain BigInt fields
 * @returns Course with serialized BigInt fields
 */
// biome-ignore  lint/suspicious/noExplicitAny: no
export function serializeCourse(course: any): any {
  if (!course) return course;

  const serialized = serializeBigInt(course);

  // Handle nested assets
  if (serialized.thumbnail) {
    serialized.thumbnail = serializeAsset(serialized.thumbnail);
  }

  if (serialized.promoVideo) {
    serialized.promoVideo = serializeAsset(serialized.promoVideo);
  }

  // Handle chapters and lessons with assets
  if (serialized.chapters) {
    // biome-ignore  lint/suspicious/noExplicitAny: no
    serialized.chapters = serialized.chapters.map((chapter: any) => ({
      ...chapter,
      // biome-ignore  lint/suspicious/noExplicitAny: no
      lessons: chapter.lessons?.map((lesson: any) => ({
        ...lesson,
        mediaAsset: lesson.mediaAsset
          ? serializeAsset(lesson.mediaAsset)
          : undefined,
        // biome-ignore  lint/suspicious/noExplicitAny: no
        resources: lesson.resources?.map((resource: any) => ({
          ...resource,
          asset: resource.asset ? serializeAsset(resource.asset) : undefined,
        })),
      })),
    }));
  }

  return serialized;
}
