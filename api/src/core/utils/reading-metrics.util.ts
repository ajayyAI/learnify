import stripTags from 'striptags';

/**
 * Default words-per-minute benchmark (average adult reader).
 * Adjust via configuration if needed.
 */
export const DEFAULT_WPM = 200;

export interface ReadingMetrics {
  wordCount: number;
  minutes: number; // rounded-up whole minutes, min 1 when wordCount>0
}

/**
 * Computes word count and estimated reading time (in whole minutes).
 * @param html HTML string to analyse
 * @param wpm Words per minute baseline (defaults to 200)
 */
export function getReadingMetrics(
  html: string,
  wpm: number = DEFAULT_WPM,
): ReadingMetrics {
  if (!html) return { wordCount: 0, minutes: 0 };

  // Strip tags and normalise whitespace
  const text = stripTags(html).replace(/\s+/g, ' ').trim();
  if (!text) return { wordCount: 0, minutes: 0 };

  const wordCount = text.split(' ').length;
  const minutes = Math.max(1, Math.ceil(wordCount / wpm));

  return { wordCount, minutes };
}
