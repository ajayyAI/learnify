import { Injectable, Logger } from '@nestjs/common';
import { AssetType } from '@prisma/client';
import { ASSET_CONFIG, ERROR_MESSAGES } from '../constants/asset.constants';
import { MimeTypeUtil } from '../utils';

const INVALID_CHARS_REGEX = /[<>:"/\\|?*]/;

/**
 * Service responsible for validating asset properties
 * Centralizes validation logic for file size, MIME types, etc.
 */
@Injectable()
export class AssetValidationService {
  private readonly logger = new Logger(AssetValidationService.name);

  /**
   * Validate file size against maximum allowed size for the specific asset type
   *
   * @param fileSizeBytes - Size of the file in bytes
   * @param assetType - Type of the asset (used to determine appropriate size limit)
   * @param customMaxSize - Optional custom maximum size
   * @returns Validation result
   */
  public validateFileSize(
    fileSizeBytes: number,
    assetType: AssetType,
    customMaxSize?: number,
  ) {
    const typeMaxSize =
      ASSET_CONFIG.MAX_FILE_SIZES[assetType] ||
      ASSET_CONFIG.MAX_FILE_SIZES.OTHER;
    const maxSize = customMaxSize || typeMaxSize;

    if (fileSizeBytes > maxSize) {
      const readableFileSize = this.formatByteSize(fileSizeBytes);
      const readableMaxSize = this.formatByteSize(maxSize);

      const message = ERROR_MESSAGES.FILE_SIZE_EXCEEDED.replace(
        '%s',
        readableFileSize,
      ).replace('%s', readableMaxSize);

      this.logger.warn(
        `${message} (${fileSizeBytes} > ${maxSize} bytes for ${assetType})`,
      );

      return {
        isValid: false,
        message,
      };
    }

    return { isValid: true };
  }

  /**
   * Helper method to format byte sizes in human-readable format
   *
   * @param bytes - Size in bytes
   * @returns Human-readable size string (e.g., "4.2 MB")
   */
  private formatByteSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }

  /**
   * Validate MIME type against allowed types for the asset type
   *
   * @param mimeType - MIME type to validate
   * @param assetType - Type of asset being validated
   * @returns Validation result
   */
  public validateMimeType(mimeType: string, assetType: AssetType) {
    if (!mimeType) {
      return {
        isValid: false,
        message: 'MIME type is required',
      };
    }

    let isValid = false;

    switch (assetType) {
      case AssetType.IMAGE:
        isValid = MimeTypeUtil.isImage(mimeType);
        break;
      case AssetType.VIDEO:
        isValid = MimeTypeUtil.isVideo(mimeType);
        break;
      case AssetType.DOCUMENT:
        isValid = MimeTypeUtil.isDocument(mimeType);
        break;
      case AssetType.AUDIO:
        isValid = MimeTypeUtil.isAudio(mimeType);
        break;
      default:
        isValid = true;
    }

    if (!isValid) {
      const allowedTypes = MimeTypeUtil.getAllowedTypesForAssetType(assetType);
      const message = ERROR_MESSAGES.INVALID_MIME_TYPE.replace(
        '%s',
        mimeType,
      ).replace('%s', allowedTypes.join(', '));

      this.logger.warn(message);

      return {
        isValid: false,
        message,
      };
    }

    return { isValid: true };
  }

  /**
   * Validate asset name against length and character restrictions
   *
   * @param fileName - Name of the file
   * @returns Validation result
   */
  public validateFileName(fileName: string) {
    if (!fileName || fileName.trim().length === 0) {
      return {
        isValid: false,
        message: 'File name cannot be empty',
      };
    }

    if (fileName.length > 255) {
      return {
        isValid: false,
        message: 'File name is too long (maximum 255 characters)',
      };
    }

    if (INVALID_CHARS_REGEX.test(fileName)) {
      return {
        isValid: false,
        message: 'File name contains invalid characters: < > : " / \\ | ? *',
      };
    }

    return { isValid: true };
  }

  /**
   * Comprehensive validation of asset options
   *
   * @param options - Object containing asset properties
   * @returns Validation result
   */
  public validateAssetOptions(options: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    type: AssetType;
  }) {
    // Validate file name
    const fileNameValidation = this.validateFileName(options.fileName);
    if (!fileNameValidation.isValid) {
      return fileNameValidation;
    }

    // Validate MIME type
    const mimeTypeValidation = this.validateMimeType(
      options.mimeType,
      options.type,
    );
    if (!mimeTypeValidation.isValid) {
      return mimeTypeValidation;
    }

    // Validate file size with asset-type specific limits
    const fileSizeValidation = this.validateFileSize(
      options.fileSizeBytes,
      options.type,
    );
    if (!fileSizeValidation.isValid) {
      return fileSizeValidation;
    }

    return { isValid: true };
  }
}
