'use client';

import {
  MAX_DOCUMENT_COMPLETION_PERCENTAGE,
  MAX_DOCUMENT_COMPLETION_TIME_SECONDS,
  MIN_DOCUMENT_COMPLETION_PERCENTAGE,
  MIN_DOCUMENT_COMPLETION_TIME_SECONDS,
} from './constants';

/**
 * Utility functions for document progress tracking
 */
export const DocumentUtils = {
  // Pre-compile regex for better performance
  htmlTagsRegex: /<[^>]*>/g,
  whitespaceRegex: /\s+/,

  /**
   * Calculate appropriate reading time based on content length
   * Uses industry standard reading speed of 250 words per minute
   */
  calculateReadingTime(content: string): number {
    if (!content) return 7000; // Default 7 seconds

    // Strip HTML tags and count words
    const plainText = content.replace(this.htmlTagsRegex, '');
    const wordCount = plainText.split(this.whitespaceRegex).length;

    // Industry standard: average reading speed is 200-250 words per minute
    // We'll use a conservative approach with 250 wpm
    const readingTimeMs = (wordCount / 250) * 60 * 1000;

    // Set minimum and maximum time limits
    return Math.max(7000, Math.min(readingTimeMs, 120000));
  },

  /**
   * Get reading time in milliseconds from lesson data
   * Uses readingTimeMinutes if available, otherwise calculates from content
   * For documents with reading time <= 1 minute, we use 7 seconds
   */
  getReadingTimeMs(lessonData: {
    content?: { body?: string; readingTimeMinutes?: number } | null;
  }): number {
    // Use readingTimeMinutes if available and valid
    if (
      lessonData?.content?.readingTimeMinutes &&
      lessonData.content.readingTimeMinutes > 1
    ) {
      return lessonData.content.readingTimeMinutes * 60 * 1000;
    }

    // For documents with reading time <= 1 minute or calculated from content
    if (lessonData?.content?.body) {
      const calculatedTime = this.calculateReadingTime(lessonData.content.body);
      // If calculated time is less than or equal to 1 minute (60000ms), use 7 seconds
      return calculatedTime <= 60000 ? 7000 : calculatedTime;
    }

    // Default fallback
    return 7000; // 7 seconds
  },

  /**
   * Calculate appropriate auto-completion time based on document length and complexity
   * Uses an adaptive approach based on reading time
   *
   * @param readingTimeMs - Estimated reading time in milliseconds
   * @returns Auto-completion time in milliseconds
   */
  calculateAutoCompletionTime(readingTimeMs: number): number {
    // For very short documents (≤ 1 minute), use a fixed short time
    if (readingTimeMs <= 60000) {
      return 7000; // 7 seconds
    }

    // Convert reading time to seconds for easier calculation
    const readingTimeSec = readingTimeMs / 1000;

    // For longer documents, use an adaptive approach based on length
    // Shorter documents use a higher percentage of estimated time
    // Longer documents use a lower percentage of estimated time
    const completionPercentage = Math.max(
      MIN_DOCUMENT_COMPLETION_PERCENTAGE,
      MAX_DOCUMENT_COMPLETION_PERCENTAGE - readingTimeSec / 1200 // Gradually decrease percentage as length increases
    );

    // Calculate completion time based on percentage of reading time
    const calculatedTimeSec = readingTimeSec * completionPercentage;

    // Ensure completion time is within reasonable bounds
    const boundedTimeSec = Math.max(
      MIN_DOCUMENT_COMPLETION_TIME_SECONDS,
      Math.min(calculatedTimeSec, MAX_DOCUMENT_COMPLETION_TIME_SECONDS)
    );

    // Convert back to milliseconds
    return boundedTimeSec * 1000;
  },
};
