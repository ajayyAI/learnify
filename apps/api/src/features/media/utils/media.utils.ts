import { randomUUID } from "node:crypto";

export enum MediaType {
  USER_AVATAR = "avatars",
  COURSE_THUMBNAIL = "thumbnails/courses",
  COURSE_PREVIEW = "videos/courses/previews",
  COURSE_CHAPTER = "videos/courses/chapters",
  COURSE_DOCUMENT = "documents/courses",
  USER_IMAGES = "images/users",
  USER_DOCUMENTS = "documents/users",
}

interface GenerateKeyOptions {
  type: MediaType;
  filename: string;
  userId?: string;
  courseId?: string;
  chapterId?: string;
}

/**
 * Generates consistent S3 keys for different types of media
 */
export function generateMediaKey({
  type,
  filename,
  userId,
  courseId,
  chapterId,
}: GenerateKeyOptions): string {
  const timestamp = Date.now();
  const uniqueId = randomUUID();
  const extension = filename.split(".").pop()?.toLowerCase() || "";

  switch (type) {
    case MediaType.USER_AVATAR:
      return `${type}/${userId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.COURSE_THUMBNAIL:
      return `${type}/${courseId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.COURSE_PREVIEW:
      return `${type}/${courseId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.COURSE_CHAPTER:
      return `${type}/${courseId}/${chapterId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.COURSE_DOCUMENT:
      return `${type}/${courseId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.USER_IMAGES:
      return `${type}/${userId}/${timestamp}_${uniqueId}.${extension}`;

    case MediaType.USER_DOCUMENTS:
      return `${type}/${userId}/${timestamp}_${uniqueId}.${extension}`;

    default:
      throw new Error(`Invalid media type: ${type}`);
  }
}
