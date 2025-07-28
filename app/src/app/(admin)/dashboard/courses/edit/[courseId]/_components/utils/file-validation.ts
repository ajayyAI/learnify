/**
 * File validation utilities for course assets
 */

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates video file for promo video upload
 */
export function validateVideoFile(file: File): FileValidationResult {
  // Check file type
  if (!file.type.startsWith('video/')) {
    return {
      isValid: false,
      error: 'Please select a video file.',
    };
  }

  // Check file size (1GB limit)
  const maxSize = 1024 * 1024 * 1024; // 1GB
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'Video file size must be less than 1GB.',
    };
  }

  // Check supported formats
  const supportedFormats = [
    'video/mp4',
    'video/webm',
    'video/quicktime', // .mov
    'video/x-msvideo', // .avi
  ];

  if (!supportedFormats.includes(file.type)) {
    return {
      isValid: false,
      error: 'Supported formats: MP4, WebM, MOV, AVI.',
    };
  }

  return { isValid: true };
}

/**
 * Validates image file for thumbnail upload
 */
export function validateImageFile(file: File): FileValidationResult {
  // Check file type
  if (!file.type.startsWith('image/')) {
    return {
      isValid: false,
      error: 'Please select an image file.',
    };
  }

  // Check file size (5MB limit)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'Image size must be less than 5MB.',
    };
  }

  // Check supported formats
  const supportedFormats = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];

  if (!supportedFormats.includes(file.type)) {
    return {
      isValid: false,
      error: 'Supported formats: JPG, PNG, WebP.',
    };
  }

  return { isValid: true };
}
