/**
 * Formats seconds into a human-readable time string (e.g., "2h 30m" or "45m")
 * @param seconds - Total duration in seconds
 * @returns Formatted time string
 */
export const formatTimeFromSeconds = (seconds: number): string => {
  if (!seconds || seconds <= 0) return '0m';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
  }

  return `${minutes}m`;
};
