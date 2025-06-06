import { z } from 'zod';

export const externalResourceSchema = z.object({
  resourceTitle: z
    .string()
    .trim()
    .min(1, 'Resource title is required')
    .max(255, 'Resource title too long'),
  externalUrl: z
    .string()
    .url('Please enter a valid URL')
    .max(500, 'URL must be less than 500 characters'),
});

export const internalResourceSchema = z.object({
  resourceTitle: z
    .string()
    .trim()
    .min(1, 'Resource title is required')
    .max(255, 'Resource title too long'),
});

export const MAX_FILE_SIZE = 3 * 1024 * 1024 * 1024;
export const ACCEPTED_FILE_TYPES = [
  // Documents
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Images
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  // Audio
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  // Video
  'video/mp4',
  'video/webm',
  'video/ogg',
  // Archives
  'application/zip',
  'application/x-rar-compressed',
  // Text
  'text/plain',
  'text/csv',
];
