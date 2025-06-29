import { BadRequestException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';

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
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'img',
    'figure',
    'figcaption',
    'section',
    'article',
    'div',
    'span',
    'p',
    'br',
    'strong',
    'em',
    'u',
    'ol',
    'ul',
    'li',
    'blockquote',
    'pre',
    'code',
    'hr',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
  ],
  ALLOWED_HTML_ATTRIBUTES: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ['src', 'alt', 'title', 'width', 'height'],
    a: ['href', 'target', 'rel', 'class'],
    // Allow TipTap's class and data attributes
    '*': ['class', 'style', 'data-*', 'align'],
    div: ['class', 'style', 'data-*'],
    p: ['class', 'style', 'data-*', 'align'],
    span: ['class', 'style', 'data-*'],
  },
  SANITIZATION_THRESHOLD: 0.8, // 80% of content should remain after sanitization
};

/**
 * Supported content formats for documents
 */
export const CONTENT_FORMATS = {
  MARKDOWN: 'markdown',
  HTML: 'html',
  RICHTEXT: 'richtext',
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
  if (!(body.includes('<') && body.includes('>'))) {
    throw new BadRequestException('HTML content must contain valid HTML tags.');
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
      'HTML content contains too many disallowed tags or attributes.',
    );
  }
  if ((body.match(/<h1/g) || []).length > 1) {
    throw new BadRequestException(
      'HTML content should have only one main heading (h1).',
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
 * Validates Markdown content for structure and correctness
 * @param body - The Markdown content to validate
 * @throws BadRequestException if Markdown validation fails
 */
function validateMarkdownContent(body: string): void {
  if (!body.includes('#')) {
    throw new BadRequestException(
      'Markdown content should include at least one heading.',
    );
  }
  const codeBlocksCount = (body.match(/```/g) || []).length;
  if (codeBlocksCount % 2 !== 0) {
    throw new BadRequestException(
      'Markdown content has unbalanced code blocks. Each opening ``` should have a closing ```.',
    );
  }
  validateMarkdownLinks(body);
}

/**
 * Validates Rich Text content (from TipTap editor)
 * @param body - The Rich Text content to validate
 * @throws BadRequestException if Rich Text validation fails
 */
function validateRichTextContent(body: string): void {
  try {
    // For richtext format from TipTap, we directly validate as HTML
    // since TipTap outputs HTML, not JSON
    validateHtmlContent(body);
  } catch (error) {
    if (error instanceof BadRequestException) {
      throw error;
    }
    throw new BadRequestException('Invalid rich text content format.');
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
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('/') ||
    url.startsWith('#')
  );
}

/**
 * Validates document metadata
 * @param content - Document content with metadata
 * @throws BadRequestException if metadata is invalid
 */
function validateDocumentMetadata(content: DocumentContent): void {
  if (
    content.readingTimeMinutes !== undefined &&
    (typeof content.readingTimeMinutes !== 'number' ||
      content.readingTimeMinutes < 1)
  ) {
    throw new BadRequestException('Reading time must be a positive integer.');
  }
  if (content.lastUpdated !== undefined) {
    try {
      const date = new Date(content.lastUpdated);
      if (Number.isNaN(date.getTime())) {
        throw new Error('Invalid date');
      }
    } catch (_error) {
      throw new BadRequestException(
        'Last updated date must be a valid ISO datetime string.',
      );
    }
  }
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
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    throw new BadRequestException('Document content must be an object');
  }
  const documentData = content as Record<string, unknown>;

  // Validate required fields
  if (
    typeof documentData.body !== 'string' ||
    documentData.body.trim().length === 0
  ) {
    throw new BadRequestException('Document body content is missing or empty');
  }
  if (typeof documentData.format !== 'string') {
    throw new BadRequestException('Document format is missing');
  }

  const validFormats = Object.values(CONTENT_FORMATS);
  if (!validFormats.includes(documentData.format as ContentFormat)) {
    throw new BadRequestException(
      `Invalid document format '${documentData.format}'. Must be one of: ${validFormats.join(', ')}`,
    );
  }

  // Create a properly typed DocumentContent object for further validation
  const documentContent: DocumentContent = {
    format: documentData.format as ContentFormat,
    body: documentData.body as string,
    readingTimeMinutes: documentData.readingTimeMinutes as number | undefined,
    lastUpdated: documentData.lastUpdated as string | undefined,
  };

  // Validate document content based on format
  validateDocumentBody(documentContent.body, documentContent.format, isDraft);

  // Validate metadata
  validateDocumentMetadata(documentContent);
}
