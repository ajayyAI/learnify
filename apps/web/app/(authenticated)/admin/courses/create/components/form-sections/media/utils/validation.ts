import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  MAX_FILE_SIZE,
  UPLOAD_MESSAGES,
} from '../constants';
import type { FileType, FileValidation } from '../types';

export const FILE_VALIDATIONS: Record<FileType, FileValidation> = {
  video: {
    type: 'video',
    maxSize: MAX_FILE_SIZE.video,
    acceptedTypes: ACCEPTED_VIDEO_TYPES,
  },
  image: {
    type: 'image',
    maxSize: MAX_FILE_SIZE.image,
    acceptedTypes: ACCEPTED_IMAGE_TYPES,
  },
};

export function validateFile(
  file: File,
  validation: FileValidation
): string | null {
  if (!validation.acceptedTypes.includes(file.type)) {
    return UPLOAD_MESSAGES.TYPE_ERROR(validation.acceptedTypes);
  }
  if (file.size > validation.maxSize) {
    return UPLOAD_MESSAGES.SIZE_ERROR(validation.type);
  }
  return null;
}
