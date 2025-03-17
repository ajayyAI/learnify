import { BadRequestException } from "@nestjs/common";
import { ContentType } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { ContentFormat, DocumentContent, DocumentResource } from "../types";

/**
 * Constants for document content validation
 */
export const DOCUMENT_VALIDATION = {
  MIN_BODY_LENGTH: 50,
  MIN_DRAFT_BODY_LENGTH: 3,
  MAX_BODY_LENGTH: 50000,
  MAX_TITLE_LENGTH: 100,
  MAX_RESOURCES: 20,
  ALLOWED_HTML_TAGS: [
    ...sanitizeHtml.defaults.allowedTags,
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "img",
    "figure",
    "figcaption",
    "section",
    "article",
  ],
  ALLOWED_HTML_ATTRIBUTES: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ["src", "alt", "title", "width", "height"],
    a: ["href", "target", "rel"],
  },
  SANITIZATION_THRESHOLD: 0.8, // 80% of content should remain after sanitization
};

/**
 * Supported content formats for documents
 */
export const CONTENT_FORMATS = {
  MARKDOWN: "markdown",
  HTML: "html",
  RICHTEXT: "richtext",
} as const;

/**
 * Validates the length of document body content for drafts (more permissive)
 * @param body The document body content
 * @throws BadRequestException if validation fails
 */
function validateDraftBodyLength(body: string): void {
  if (body.length < DOCUMENT_VALIDATION.MIN_DRAFT_BODY_LENGTH) {
    throw new BadRequestException(
      `Document content is too short. It must be at least ${DOCUMENT_VALIDATION.MIN_DRAFT_BODY_LENGTH} characters long.`,
    );
  }
  if (body.length > DOCUMENT_VALIDATION.MAX_BODY_LENGTH) {
    throw new BadRequestException(
      `Document content is too long. It must not exceed ${DOCUMENT_VALIDATION.MAX_BODY_LENGTH} characters.`,
    );
  }
}

/**
 * Validates the length of document body content for publishing (more strict)
 * @param body The document body content
 * @throws BadRequestException if validation fails
 */
function validateBodyLength(body: string): void {
  if (body.length < DOCUMENT_VALIDATION.MIN_BODY_LENGTH) {
    throw new BadRequestException(
      `Document content is too short. It must be at least ${DOCUMENT_VALIDATION.MIN_BODY_LENGTH} characters long.`,
    );
  }
  if (body.length > DOCUMENT_VALIDATION.MAX_BODY_LENGTH) {
    throw new BadRequestException(
      `Document content is too long. It must not exceed ${DOCUMENT_VALIDATION.MAX_BODY_LENGTH} characters.`,
    );
  }
}

/**
 * Validates HTML content for structure and security
 * @param body - The HTML content to validate
 * @throws BadRequestException if HTML validation fails
 */
function validateHtmlContent(body: string): void {
  if (!(body.includes("<") && body.includes(">"))) {
    throw new BadRequestException("HTML content must contain valid HTML tags.");
  }
  const sanitizedHtml = sanitizeHtml(body, {
    allowedTags: [...DOCUMENT_VALIDATION.ALLOWED_HTML_TAGS],
    allowedAttributes: DOCUMENT_VALIDATION.ALLOWED_HTML_ATTRIBUTES,
  });
  if (
    sanitizedHtml.length <
    body.length * DOCUMENT_VALIDATION.SANITIZATION_THRESHOLD
  ) {
    throw new BadRequestException(
      "HTML content contains too many disallowed tags or attributes.",
    );
  }
  if ((body.match(/<h1/g) || []).length > 1) {
    throw new BadRequestException(
      "HTML content should have only one main heading (h1).",
    );
  }
}

/**
 * Validates links in Markdown content
 * @param body - The Markdown content to validate
 * @throws BadRequestException if link validation fails
 */
function validateMarkdownLinks(body: string): void {
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const links = Array.from(body.matchAll(linkRegex));
  for (const match of links) {
    const url = match[2];
    if (!isValidLinkUrl(url)) {
      throw new BadRequestException(
        `Invalid link found: ${match[0]}. URLs should start with http://, https://, / or #.`,
      );
    }
  }
}

/**
 * Validates if a URL is valid for links
 * @param url - The URL to validate
 * @returns True if URL is valid
 */
function isValidLinkUrl(url: string): boolean {
  if (!url) {
    return false;
  }
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("/") ||
    url.startsWith("#")
  );
}

/**
 * Validates Markdown content for structure and correctness
 * @param body - The Markdown content to validate
 * @throws BadRequestException if Markdown validation fails
 */
function validateMarkdownContent(body: string): void {
  if (!body.includes("#")) {
    throw new BadRequestException(
      "Markdown content should include at least one heading.",
    );
  }
  const codeBlocksCount = (body.match(/```/g) || []).length;
  if (codeBlocksCount % 2 !== 0) {
    throw new BadRequestException(
      "Markdown content has unbalanced code blocks. Each opening ``` should have a closing ```.",
    );
  }
  validateMarkdownLinks(body);
}

/**
 * Validates Rich Text content (JSON format)
 * @param body - The Rich Text content to validate
 * @throws BadRequestException if Rich Text validation fails
 */
function validateRichTextContent(body: string): void {
  try {
    const parsedContent = JSON.parse(body);
    if (!(parsedContent.blocks && Array.isArray(parsedContent.blocks))) {
      throw new BadRequestException(
        "Rich text content must contain a 'blocks' array.",
      );
    }
    if (parsedContent.blocks.length === 0) {
      throw new BadRequestException(
        "Rich text content must contain at least one content block.",
      );
    }
    const serializedContent = JSON.stringify(parsedContent);
    if (
      serializedContent.includes("<script") ||
      serializedContent.includes("javascript:")
    ) {
      throw new BadRequestException(
        "Rich text content contains potentially harmful script tags or JavaScript URIs.",
      );
    }
  } catch (error) {
    if (error instanceof BadRequestException) {
      throw error;
    }
    throw new BadRequestException(
      "Invalid rich text content format. Content must be valid JSON.",
    );
  }
}

/**
 * Validates the document body content based on its format
 * @param body - The document body content
 * @param format - The format of the document
 * @param isDraft - Whether the document is a draft
 * @throws BadRequestException if validation fails
 */
function validateDocumentBody(
  body: string,
  format: ContentFormat,
  isDraft: boolean,
): void {
  const trimmedBody = body.trim();
  if (isDraft) {
    validateDraftBodyLength(trimmedBody);
  } else {
    validateBodyLength(trimmedBody);
  }
  switch (format) {
    case CONTENT_FORMATS.HTML:
      validateHtmlContent(trimmedBody);
      break;
    case CONTENT_FORMATS.MARKDOWN:
      validateMarkdownContent(trimmedBody);
      break;
    case CONTENT_FORMATS.RICHTEXT:
      validateRichTextContent(trimmedBody);
      break;
    default:
      throw new BadRequestException(`Unsupported document format: ${format}`);
  }
}

/**
 * Validates document metadata
 * @param content - Document content with metadata
 * @throws BadRequestException if metadata is invalid
 */
function validateDocumentMetadata(content: DocumentContent): void {
  if (content.readingTimeMinutes !== undefined) {
    if (
      typeof content.readingTimeMinutes !== "number" ||
      content.readingTimeMinutes < 1
    ) {
      throw new BadRequestException("Reading time must be a positive integer.");
    }
  }
  if (content.lastUpdated !== undefined) {
    try {
      const date = new Date(content.lastUpdated);
      if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid date");
      }
    } catch (_error) {
      throw new BadRequestException(
        "Last updated date must be a valid ISO datetime string.",
      );
    }
  }
}

/**
 * Validates a single document resource
 * @param resource - The resource to validate
 * @param index - Index of the resource in the array
 * @throws BadRequestException if resource is invalid
 */
function validateDocumentResource(
  resource: DocumentResource,
  index: number,
): void {
  if (!resource.title || resource.title.trim().length === 0) {
    throw new BadRequestException(
      `Resource at index ${index} must have a non-empty title.`,
    );
  }
  if (resource.type === "link") {
    if (!(resource.url && isValidUrl(resource.url))) {
      throw new BadRequestException(
        `Resource "${resource.title}" must have a valid URL.`,
      );
    }
  } else if (resource.type === "attachment") {
    if (!resource.assetId || resource.assetId.trim().length === 0) {
      throw new BadRequestException(
        `Attachment resource "${resource.title}" must have a valid assetId.`,
      );
    }
  }
}

/**
 * Validates document resources
 * @param resources - Array of resources to validate
 * @throws BadRequestException if resources are invalid
 */
function validateDocumentResources(resources: DocumentResource[]): void {
  if (!Array.isArray(resources)) {
    return;
  }
  if (resources.length > DOCUMENT_VALIDATION.MAX_RESOURCES) {
    throw new BadRequestException(
      `Document cannot have more than ${DOCUMENT_VALIDATION.MAX_RESOURCES} resources.`,
    );
  }
  resources.forEach((resource, index) =>
    validateDocumentResource(resource, index),
  );
}

/**
 * Validates if a string is a valid URL
 * @param url - The URL to validate
 * @returns True if URL is valid
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Creates a typed DocumentContent object from raw data
 * @param documentData - The raw document data
 * @returns A properly typed DocumentContent object
 */
function createDocumentContent(
  documentData: Record<string, unknown>,
): DocumentContent {
  return {
    format: documentData.format as ContentFormat,
    body: documentData.body as string,
    readingTimeMinutes:
      typeof documentData.readingTimeMinutes === "number"
        ? documentData.readingTimeMinutes
        : undefined,
    author:
      typeof documentData.author === "string" ? documentData.author : undefined,
    lastUpdated:
      typeof documentData.lastUpdated === "string"
        ? documentData.lastUpdated
        : undefined,
    resources: Array.isArray(documentData.resources)
      ? (documentData.resources as DocumentResource[])
      : undefined,
    showTableOfContents:
      typeof documentData.showTableOfContents === "boolean"
        ? documentData.showTableOfContents
        : undefined,
  };
}

/**
 * Validates lesson content with document type
 * @param content - The lesson content to validate
 * @param isDraft - Whether the document is a draft
 * @throws BadRequestException if validation fails
 */
export function validateLessonDocumentContent(
  content: unknown,
  isDraft: boolean,
): void {
  // Validate content is an object
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    throw new BadRequestException("Document content must be an object");
  }
  const contentObj = content as Record<string, unknown>;

  // Validate the discriminated union structure
  if (contentObj.contentType !== ContentType.DOCUMENT) {
    throw new BadRequestException(
      `Content type mismatch. Expected '${ContentType.DOCUMENT}' but got '${contentObj.contentType}'`,
    );
  }

  // Validate data object exists
  if (
    !contentObj.data ||
    typeof contentObj.data !== "object" ||
    Array.isArray(contentObj.data)
  ) {
    throw new BadRequestException(
      "Document content must have a valid 'data' object",
    );
  }
  const documentData = contentObj.data as Record<string, unknown>;

  // Validate required fields
  if (
    typeof documentData.body !== "string" ||
    documentData.body.trim().length === 0
  ) {
    throw new BadRequestException("Document body content is missing or empty");
  }
  if (typeof documentData.format !== "string") {
    throw new BadRequestException("Document format is missing");
  }

  const validFormats = Object.values(CONTENT_FORMATS);
  if (!validFormats.includes(documentData.format as ContentFormat)) {
    throw new BadRequestException(
      `Invalid document format '${documentData.format}'. Must be one of: ${validFormats.join(", ")}`,
    );
  }

  // Create a properly typed DocumentContent object for further validation
  const documentContent = createDocumentContent(documentData);

  // Validate document content based on format
  validateDocumentBody(documentContent.body, documentContent.format, isDraft);

  // Validate metadata and resources
  validateDocumentMetadata(documentContent);
  if (documentContent.resources) {
    validateDocumentResources(documentContent.resources);
  }
}
