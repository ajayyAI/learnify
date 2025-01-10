export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

export const MAX_FILE_SIZE = {
  image: 5 * 1024 * 1024, // 5MB
  video: 500 * 1024 * 1024, // 500MB
} as const;

export const UPLOAD_MESSAGES = {
  UPLOADING: 'Uploading...',
  COMPLETE: 'Upload complete',
  SIZE_ERROR: (type: string) =>
    `File too large. Maximum size: ${MAX_FILE_SIZE[type as keyof typeof MAX_FILE_SIZE] / (1024 * 1024)}MB`,
  TYPE_ERROR: (types: string[]) =>
    `Invalid file type. Accepted types: ${types.join(', ')}`,
} as const;

// Cache URLs for 5 minutes
export const CACHE_DURATION = 5 * 60 * 1000;
