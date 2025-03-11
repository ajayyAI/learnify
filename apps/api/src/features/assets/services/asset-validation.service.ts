import { Injectable, Logger } from "@nestjs/common";
import { AssetType } from "@prisma/client";
import { ASSET_CONFIG, ERROR_MESSAGES } from "../constants/asset.constants";
import { MimeTypeUtil } from "../utils";

const INVALID_CHARS_REGEX = /[<>:"/\\|?*]/;

/**
 * Service responsible for validating asset properties
 * Centralizes validation logic for file size, MIME types, etc.
 */
@Injectable()
export class AssetValidationService {
  private readonly logger = new Logger(AssetValidationService.name);

  /**
   * Validate file size against maximum allowed size
   *
   * @param fileSizeBytes - Size of the file in bytes
   * @param customMaxSize - Optional custom maximum size
   * @returns Validation result
   */
  public validateFileSize(fileSizeBytes: number, customMaxSize?: number) {
    const maxSize = customMaxSize || ASSET_CONFIG.MAX_FILE_SIZE_BYTES;

    if (fileSizeBytes > maxSize) {
      const message = ERROR_MESSAGES.FILE_SIZE_EXCEEDED.replace(
        "%s",
        `${fileSizeBytes} bytes`,
      ).replace("%s", `${maxSize} bytes`);

      this.logger.warn(message);

      return {
        isValid: false,
        message,
      };
    }

    return { isValid: true };
  }

  /**
   * Validate MIME type against allowed types for the asset type
   *
   * @param mimeType - MIME type to validate
   * @param assetType - Type of asset being validated
   * @returns Validation result
   */
  public validateMimeType(mimeType: string, assetType: AssetType) {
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
        "%s",
        mimeType,
      ).replace("%s", allowedTypes.join(", "));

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
        message: "File name cannot be empty",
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

    // Validate file size
    const fileSizeValidation = this.validateFileSize(options.fileSizeBytes);
    if (!fileSizeValidation.isValid) {
      return fileSizeValidation;
    }

    return { isValid: true };
  }
}
