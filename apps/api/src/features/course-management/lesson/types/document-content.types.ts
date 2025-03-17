/**
 * Supported document content formats
 */
export type ContentFormat = "markdown" | "html" | "richtext";

/**
 * Resource types for document content
 */
export type ResourceType = "link" | "attachment";

/**
 * Document resource structure
 */
export interface DocumentResource {
  readonly type: ResourceType;
  readonly title: string;
  readonly url?: string;
  readonly assetId?: string;
}

/**
 * Document content structure
 */
export interface DocumentContent {
  readonly format: ContentFormat;
  readonly body: string;
  readonly readingTimeMinutes?: number;
  readonly author?: string;
  readonly lastUpdated?: string;
  readonly resources?: DocumentResource[];
  readonly showTableOfContents?: boolean;
}

/**
 * Result of document validation
 */
export interface DocumentValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
}
