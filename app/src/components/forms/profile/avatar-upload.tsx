'use client';

import { ImageCropper } from '@/components/global/image-cropper';
import { toast } from '@/components/ui/sonner';
import { useConfirmAssetUpload } from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import { useProfileAvatarUpload } from '@/hooks/user';
import { useSessionContext } from '@/providers/session-provider';
import imageCompression from 'browser-image-compression';
import { Camera, Loader2, User } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';

export interface AvatarUploadProps {
  userName: string;
  currentImage?: string | null;
  disabled?: boolean;
  onAvatarChange?: (assetId: string | null) => void;
}

interface AvatarState {
  previewUrl?: string;
  isImageLoading: boolean;
  isUploading: boolean;
  uploadProgress: number;
  assetId?: string;
  croppingFile: File | null;
  croppingSrc: string | null;
}

const initialState: AvatarState = {
  previewUrl: undefined,
  isImageLoading: false,
  isUploading: false,
  uploadProgress: 0,
  assetId: undefined,
  croppingFile: null,
  croppingSrc: null,
};

type AvatarAction =
  | { type: 'SET_PREVIEW_URL'; payload: string }
  | { type: 'SET_IMAGE_LOADING'; payload: boolean }
  | { type: 'SET_UPLOADING'; payload: boolean }
  | { type: 'SET_UPLOAD_PROGRESS'; payload: number }
  | { type: 'SET_ASSET_ID'; payload: string }
  | { type: 'SET_CROPPING'; payload: { file: File; src: string } }
  | { type: 'CANCEL_CROPPING' }
  | { type: 'PREPARE_UPLOAD'; payload: { file: File; previewUrl: string } };

// Reducer function
function avatarUploadReducer(
  state: AvatarState,
  action: AvatarAction
): AvatarState {
  switch (action.type) {
    case 'SET_PREVIEW_URL':
      return { ...state, previewUrl: action.payload };
    case 'SET_IMAGE_LOADING':
      return { ...state, isImageLoading: action.payload };
    case 'SET_UPLOADING':
      return { ...state, isUploading: action.payload };
    case 'SET_UPLOAD_PROGRESS':
      return { ...state, uploadProgress: action.payload };
    case 'SET_ASSET_ID':
      return { ...state, assetId: action.payload };
    case 'SET_CROPPING':
      return {
        ...state,
        croppingFile: action.payload.file,
        croppingSrc: action.payload.src,
      };
    case 'CANCEL_CROPPING':
      return {
        ...state,
        croppingFile: null,
        croppingSrc: null,
      };
    case 'PREPARE_UPLOAD':
      return {
        ...state,
        croppingFile: null,
        croppingSrc: null,
        previewUrl: action.payload.previewUrl,
        isImageLoading: true,
      };
    default:
      return state;
  }
}

/**
 * Custom hook to manage URL creation and cleanup for file previews
 */
function useUrlManager() {
  const urlMap = useRef<Map<File, string>>(new Map());

  // Create a URL for a file
  const createUrl = useCallback((file: File): string => {
    const url = URL.createObjectURL(file);
    urlMap.current.set(file, url);
    return url;
  }, []);

  // Revoke a URL for a file
  const revokeUrl = useCallback((file: File): void => {
    const url = urlMap.current.get(file);
    if (url) {
      URL.revokeObjectURL(url);
      urlMap.current.delete(file);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      urlMap.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
      urlMap.current.clear();
    };
  }, []);

  return { createUrl, revokeUrl };
}

/**
 * Avatar upload component for profile pictures
 *
 * This component allows users to upload and crop a profile picture.
 * It shows a circular avatar with an overlay on hover for uploading a new image.
 */
export function AvatarUpload({
  userName,
  currentImage,
  disabled = false,
  onAvatarChange,
}: AvatarUploadProps) {
  const { user } = useSessionContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [state, dispatch] = useReducer(avatarUploadReducer, {
    ...initialState,
    previewUrl: currentImage || undefined,
    isImageLoading: !!currentImage,
  });

  const { createUrl, revokeUrl } = useUrlManager();

  // Initial asset creation mutation
  const avatarUploadMutation = useProfileAvatarUpload({
    onSuccess: (data: { assetId: string; uploadUrl: string }) => {
      dispatch({ type: 'SET_ASSET_ID', payload: data.assetId });
    },
  });

  // Asset confirmation mutation
  const confirmUploadMutation = useConfirmAssetUpload({
    onSuccess: (data) => {
      dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 100 });
      dispatch({ type: 'SET_UPLOADING', payload: false });
      onAvatarChange?.(data.assetId);
    },
    onError: (error) => {
      toast.error(`Failed to confirm upload: ${error.message}`);
      dispatch({ type: 'SET_UPLOADING', payload: false });
    },
  });

  const { uploadToSignedUrl, reset: resetUpload } = useS3Upload();

  useEffect(() => {
    if (currentImage && !state.previewUrl) {
      dispatch({ type: 'SET_PREVIEW_URL', payload: currentImage });
    }
  }, [currentImage, state.previewUrl]);

  const validateFile = useCallback((file: File): string | null => {
    try {
      const maxSize = 5 * 1024 * 1024; // 5MB limit
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

      if (file.size > maxSize) {
        return `File size exceeds ${(maxSize / (1024 * 1024)).toFixed(2)} MB`;
      }

      if (!allowedTypes.includes(file.type)) {
        return `Invalid file type. Allowed types: ${allowedTypes
          .map((type) => type.split('/')[1])
          .join(', ')}`;
      }

      return null;
    } catch (_error) {
      toast.error('Error validating file');
      return 'Error validating file';
    }
  }, []);

  /**
   * Compresses an image file using browser-image-compression
   * @param file Original image file
   * @returns Compressed image file
   */
  const compressImage = useCallback(async (file: File): Promise<File> => {
    try {
      // Options for compression
      const options = {
        maxSizeMB: 1, // Max size in MB
        maxWidthOrHeight: 1920, // Max width/height
        useWebWorker: true,
        fileType: 'image/webp', // Convert to WebP for better compression
        initialQuality: 0.8, // Initial quality
      };

      // Compress the image
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Image compression failed:', error);
      toast.error('Image optimization failed, using original file');
      return file; // Return original file if compression fails
    }
  }, []);

  /**
   * Handle file upload after cropping with proper asset confirmation
   */
  const handleUpload = useCallback(
    async (file: File, previewUrl: string): Promise<boolean> => {
      try {
        dispatch({ type: 'PREPARE_UPLOAD', payload: { file, previewUrl } });
        dispatch({ type: 'SET_UPLOADING', payload: true });
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 0 });

        // Step 1: Create the asset record and get upload URL
        const uploadResponse = await avatarUploadMutation.mutateAsync({
          userId: user?.id ?? '',
          courseId: '', // Required by type but not used for profile avatars
          fileName: file.name,
          mimeType: file.type,
          fileSizeBytes: file.size,
          purpose: 'PROFILE_AVATAR',
        });

        if (!uploadResponse.assetId || !uploadResponse.uploadUrl) {
          toast.error(
            'Failed to prepare upload: Missing asset ID or upload URL'
          );
          dispatch({ type: 'SET_UPLOADING', payload: false });
          return false;
        }

        // Step 2: Upload the file to S3
        const uploadResult = await new Promise<boolean>((resolve) => {
          uploadToSignedUrl(file, uploadResponse.uploadUrl, {
            onProgress: (progress) => {
              // Limit progress to 90% until confirmation is complete
              const adjustedProgress = Math.min(progress, 90);
              dispatch({
                type: 'SET_UPLOAD_PROGRESS',
                payload: adjustedProgress,
              });
            },
            onError: (error) => {
              toast.error(`Upload failed: ${error.message || 'Unknown error'}`);
              dispatch({ type: 'SET_UPLOADING', payload: false });
              resolve(false);
            },
            onSuccess: () => {
              resolve(true);
            },
          });
        });

        if (!uploadResult) {
          return false;
        }

        // Step 3: Confirm the upload
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 95 });
        await confirmUploadMutation.mutateAsync(uploadResponse.assetId);

        resetUpload();

        // Notify user about propagation delay
        toast.success('Profile picture updated!', {
          description:
            'Your new profile picture may take a few minutes to update across the site.',
          duration: 10000,
        });

        return true;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown upload error';
        toast.error(`Upload error: ${errorMessage}`);
        dispatch({ type: 'SET_UPLOADING', payload: false });
        return false;
      }
    },
    [
      avatarUploadMutation,
      confirmUploadMutation,
      uploadToSignedUrl,
      resetUpload,
      user?.id,
    ]
  );

  /**
   * Handle file selection from the file input
   */
  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (!files || files.length === 0) return;

      const file = files[0];
      const validationError = validateFile(file);

      if (validationError) {
        toast.error(validationError);
        return;
      }

      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Send to cropper
      const url = createUrl(file);
      dispatch({ type: 'SET_CROPPING', payload: { file, src: url } });
    },
    [createUrl, validateFile]
  );

  /**
   * Handle avatar click to open file selector
   */
  const handleAvatarClick = useCallback(() => {
    if (disabled || state.isUploading) return;
    fileInputRef.current?.click();
  }, [disabled, state.isUploading]);

  /**
   * Handle keyboard events for accessibility
   */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleAvatarClick();
      }
    },
    [handleAvatarClick]
  );

  /**
   * Handle cropper cancel
   */
  const handleCropperCancel = useCallback(() => {
    if (state.croppingFile) {
      revokeUrl(state.croppingFile);
    }
    dispatch({ type: 'CANCEL_CROPPING' });
  }, [revokeUrl, state.croppingFile]);

  /**
   * Handle cropper complete
   */
  const handleCropperComplete = useCallback(
    async (croppedBlob: Blob) => {
      if (!state.croppingFile) return;

      // Convert blob to file with original name but new content
      const file = new File([croppedBlob], state.croppingFile.name, {
        type: croppedBlob.type,
      });

      // Compress the image
      const compressedFile = await compressImage(file);

      // Create preview URL
      const previewUrl = createUrl(compressedFile);

      // Upload the file
      await handleUpload(compressedFile, previewUrl);

      // Cleanup original file URL
      if (state.croppingFile) {
        revokeUrl(state.croppingFile);
      }
    },
    [createUrl, handleUpload, revokeUrl, state.croppingFile, compressImage]
  );

  return (
    <div className="flex flex-col items-center">
      <input
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled || state.isUploading}
        onChange={handleFileChange}
        ref={fileInputRef}
        type="file"
      />

      <button
        aria-label="Change profile picture"
        className="group relative cursor-pointer"
        disabled={
          disabled ||
          state.isUploading ||
          avatarUploadMutation.isPending ||
          confirmUploadMutation.isPending
        }
        onClick={handleAvatarClick}
        onKeyDown={handleKeyDown}
        type="button"
      >
        <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-gray-200">
          {state.previewUrl ? (
            <>
              {state.isImageLoading && (
                <div className="absolute inset-0 animate-pulse bg-muted" />
              )}
              <Image
                alt={`Profile avatar for ${userName}`}
                className="h-full w-full rounded-full object-cover"
                height={96}
                width={96}
                priority
                src={state.previewUrl}
                onError={() => {
                  dispatch({ type: 'SET_IMAGE_LOADING', payload: false });
                }}
                onLoad={() =>
                  dispatch({ type: 'SET_IMAGE_LOADING', payload: false })
                }
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100">
              <User className="h-12 w-12 text-gray-400" />
            </div>
          )}

          {/* Upload progress overlay */}
          {state.isUploading && (
            <div className="absolute inset-0 flex h-full w-full flex-col items-center justify-center bg-black/50">
              <Loader2 className="h-8 w-8 animate-spin text-white" />
              <span className="mt-1 text-sm text-white">
                {state.uploadProgress}%
              </span>
            </div>
          )}
        </div>

        {/* Hover overlay (only shown when not uploading) */}
        {!state.isUploading && (
          <div className="absolute inset-0 flex h-full w-full items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
            <Camera className="h-6 w-6 text-white" />
          </div>
        )}
      </button>

      <p className="mt-2 text-center text-gray-500 text-sm">Click to change</p>

      {/* Image cropper modal */}
      {state.croppingSrc && state.croppingFile && (
        <ImageCropper
          src={state.croppingSrc}
          originalFile={state.croppingFile}
          aspect={1}
          targetWidth={512}
          targetHeight={512}
          title="Crop Profile Picture"
          description="Adjust your profile picture"
          confirmText="Save"
          note="Note: Your new profile picture may take a few minutes to update across the site"
          onCancel={handleCropperCancel}
          onComplete={handleCropperComplete}
        />
      )}
    </div>
  );
}
