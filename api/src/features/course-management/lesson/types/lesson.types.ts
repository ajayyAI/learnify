import { ContentType, Lesson } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Use Prisma's JsonValue type for proper compatibility
type JsonValue = Prisma.JsonValue;

/**
 * Result of a lesson reordering operation
 */
export interface ReorderLessonsResult {
  updatedLessons: Lesson[];
  count: number;
}

/**
 * Supported content formats for document-type lessons
 */
export type ContentFormat = 'markdown' | 'html' | 'richtext';

/**
 * Document content data structure
 */
export interface DocumentContent {
  format: ContentFormat;
  body: string;
  readingTimeMinutes?: number;
  lastUpdated?: string;
}

/**
 * Type mapping for different content types
 * Currently only supporting DOCUMENT type
 */
export type LessonContentTypeMap = {
  [ContentType.DOCUMENT]: DocumentContent;
};

/**
 * Generic lesson content type
 * Currently focused on document content
 */
export type LessonContent = DocumentContent | Record<string, unknown>;
/**
 * Type for serialized lesson content (for database storage and API responses)
 * This allows for JSON serialization/deserialization
 */
export type SerializedLessonContent = JsonValue;
