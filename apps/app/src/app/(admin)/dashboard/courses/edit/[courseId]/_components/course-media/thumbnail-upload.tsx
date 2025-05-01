'use client';

import { ImageCropper } from '@/components/global/image-cropper';
import {
  useConfirmCourseAssetUpload,
  useCourseThumbnailUpload,
  useDeleteAsset,
} from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import type { CourseAssetUploadRequest } from '@/services';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from '@learnify/design-system/components/ui/file-upload';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Image as ImageIcon, Loader2, PenLine } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useReducer, useRef } from 'react';

export interface ThumbnailUploadProps {
  courseId: string;
  courseTitle?: string;
  onComplete?: (data: { assetId: string }) => void;
  currentThumbnailUrl?: string;
  className?: string;
  disabled?: boolean;
  validationOptions?: {
    maxSizeBytes?: number;
    allowedTypes?: string[];
    customValidator?: (file: File) => { valid: boolean; message?: string };
  };
}

interface ThumbnailState {
  showUploader: boolean;
  previewUrl?: string;
  isImageLoading: boolean;
  isUploading: boolean;
  uploadProgress: number;
  files: File[];
  assetId: string | null;
  croppingFile: File | null;
  croppingSrc: string | null;
}

type ThumbnailAction =
  | { type: 'SET_PREVIEW_URL'; payload: string | undefined }
  | { type: 'SET_SHOW_UPLOADER'; payload: boolean }
  | { type: 'SET_IMAGE_LOADING'; payload: boolean }
  | { type: 'SET_UPLOADING'; payload: boolean }
  | { type: 'SET_UPLOAD_PROGRESS'; payload: number }
  | { type: 'SET_FILES'; payload: File[] }
  | { type: 'SET_ASSET_ID'; payload: string | null }
  | { type: 'SET_CROPPING'; payload: { file: File | null; src: string | null } }
  | { type: 'RESET_CROPPING' }
  | { type: 'PREPARE_REPLACE' }
  | { type: 'PREPARE_UPLOAD'; payload: { file: File; previewUrl: string } };

// Reducer function
function thumbnailReducer(
  state: ThumbnailState,
  action: ThumbnailAction
): ThumbnailState {
  switch (action.type) {
    case 'SET_PREVIEW_URL':
      return { ...state, previewUrl: action.payload };
    case 'SET_SHOW_UPLOADER':
      return { ...state, showUploader: action.payload };
    case 'SET_IMAGE_LOADING':
      return { ...state, isImageLoading: action.payload };
    case 'SET_UPLOADING':
      return { ...state, isUploading: action.payload };
    case 'SET_UPLOAD_PROGRESS':
      return { ...state, uploadProgress: action.payload };
    case 'SET_FILES':
      return { ...state, files: action.payload };
    case 'SET_ASSET_ID':
      return { ...state, assetId: action.payload };
    case 'SET_CROPPING':
      return {
        ...state,
        croppingFile: action.payload.file,
        croppingSrc: action.payload.src,
      };
    case 'RESET_CROPPING':
      return {
        ...state,
        croppingFile: null,
        croppingSrc: null,
      };
    case 'PREPARE_REPLACE':
      return {
        ...state,
        showUploader: true,
        files: [],
        assetId: null,
        previewUrl: undefined,
      };
    case 'PREPARE_UPLOAD':
      return {
        ...state,
        files: [action.payload.file],
        previewUrl: action.payload.previewUrl,
        croppingFile: null,
        croppingSrc: null,
      };
    default:
      return state;
  }
}

/**
 * Custom hook for managing blob URLs
 */
function useUrlManager() {
  const urlsRef = useRef<string[]>([]);

  const createUrl = useCallback((file: File): string => {
    const url = URL.createObjectURL(file);
    urlsRef.current.push(url);
    return url;
  }, []);

  const revokeUrl = useCallback((url: string | undefined): void => {
    if (!url || url.startsWith('http')) return;

    try {
      URL.revokeObjectURL(url);
      urlsRef.current = urlsRef.current.filter((u) => u !== url);
    } catch (_error) {
      // Silently fail if URL can't be revoked
    }
  }, []);

  // Clean up all URLs on unmount
  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch (_error) {
          // Silently fail if URL can't be revoked
        }
      });
    };
  }, []);

  return { createUrl, revokeUrl };
}

export function ThumbnailUpload({
  courseId,
  courseTitle = '',
  className = '',
  disabled = false,
  validationOptions = {},
  onComplete,
  currentThumbnailUrl,
}: ThumbnailUploadProps) {
  const [state, dispatch] = useReducer(thumbnailReducer, {
    showUploader: !currentThumbnailUrl,
    previewUrl: currentThumbnailUrl,
    isImageLoading: true,
    isUploading: false,
    uploadProgress: 0,
    files: [],
    assetId: null,
    croppingFile: null,
    croppingSrc: null,
  });

  const { createUrl, revokeUrl } = useUrlManager();

  const thumbnailUploadMutation = useCourseThumbnailUpload({
    onSuccess: (data) =>
      dispatch({ type: 'SET_ASSET_ID', payload: data.assetId }),
  });

  const confirmUploadMutation = useConfirmCourseAssetUpload({
    courseId,
    onSuccess: (data) => {
      toast.success('Thumbnail updated successfully');
      dispatch({ type: 'SET_SHOW_UPLOADER', payload: false });
      dispatch({ type: 'SET_UPLOADING', payload: false });
      onComplete?.(data);
    },
  });

  const { uploadToSignedUrl, reset: resetUpload, cancel } = useS3Upload();
  const deleteAssetMutation = useDeleteAsset();

  useEffect(() => {
    if (currentThumbnailUrl && !state.previewUrl && !state.showUploader) {
      dispatch({ type: 'SET_PREVIEW_URL', payload: currentThumbnailUrl });
    }
  }, [currentThumbnailUrl, state.previewUrl, state.showUploader]);

  useEffect(() => {
    if (!state.previewUrl && !state.showUploader) {
      dispatch({ type: 'SET_SHOW_UPLOADER', payload: true });
    }
  }, [state.previewUrl, state.showUploader]);

  const validateFile = useCallback(
    (file: File): string | null => {
      try {
        const maxSize = validationOptions.maxSizeBytes ?? 5 * 1024 * 1024;
        const allowedTypes = validationOptions.allowedTypes ?? [
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif',
        ];
        const customValidator = validationOptions.customValidator;

        if (file.size > maxSize) {
          return `File size exceeds ${(maxSize / (1024 * 1024)).toFixed(2)} MB`;
        }

        if (!allowedTypes.includes(file.type)) {
          return `File type ${file.type} is not allowed. Please use: ${allowedTypes
            .map((type) => type.replace('image/', ''))
            .join(', ')}`;
        }

        if (customValidator) {
          const { valid, message } = customValidator(file);
          if (!valid) {
            return message ?? 'Invalid file';
          }
        }

        return null;
      } catch (_error) {
        // Fallback error handling - use toast instead of console.log for better UX
        toast.error('Error validating file');
        return 'Error validating file';
      }
    },
    [validationOptions]
  );

  /**
   * Handle file rejection
   */
  const handleFileReject = useCallback((_file: File, message: string) => {
    toast.error(message);
  }, []);

  /**
   * Upload file to server with comprehensive error handling
   */
  const uploadFile = useCallback(
    async (file: File): Promise<boolean> => {
      try {
        dispatch({ type: 'SET_UPLOADING', payload: true });
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 0 });

        const resp = await thumbnailUploadMutation.mutateAsync({
          courseId,
          fileName: file.name,
          mimeType: file.type,
          fileSizeBytes: file.size,
          altText: `Thumbnail for ${courseTitle}`,
        } as CourseAssetUploadRequest);

        if (!resp.assetId) {
          toast.error('Failed to prepare upload: Missing asset ID');
          dispatch({ type: 'SET_UPLOADING', payload: false });
          return false;
        }

        dispatch({ type: 'SET_ASSET_ID', payload: resp.assetId });

        await uploadToSignedUrl(file, resp.uploadUrl, {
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
            return false;
          },
          onSuccess: async () => {
            try {
              dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 95 });
              const result = await confirmUploadMutation.mutateAsync(
                resp.assetId
              );

              if (!result.assetId) {
                toast.error(
                  'Failed to confirm upload: Missing asset ID in response'
                );
                dispatch({ type: 'SET_UPLOADING', payload: false });
                return false;
              }

              dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: 100 });
              return true;
            } catch (_confirmErr) {
              const errorMessage =
                _confirmErr instanceof Error
                  ? _confirmErr.message
                  : 'Failed to confirm upload';

              toast.error(errorMessage);
              dispatch({ type: 'SET_UPLOADING', payload: false });
              return false;
            }
          },
        });

        resetUpload();
        return true;
      } catch (_err) {
        const errorMessage =
          _err instanceof Error ? _err.message : 'Unknown upload error';

        toast.error(`Upload error: ${errorMessage}`);
        dispatch({ type: 'SET_UPLOADING', payload: false });
        return false;
      }
    },
    [
      courseId,
      courseTitle,
      thumbnailUploadMutation,
      uploadToSignedUrl,
      confirmUploadMutation,
      resetUpload,
    ]
  );

  /**
   * Handle file selection
   */
  const handleFilesChange = useCallback(
    (newFiles: File[]) => {
      // Adding a new file - send to cropper first
      if (newFiles.length > state.files.length) {
        const file = newFiles[0];
        const url = createUrl(file);
        dispatch({ type: 'SET_CROPPING', payload: { file, src: url } });
        dispatch({ type: 'SET_FILES', payload: [] });
        return;
      }

      // Removing a file
      if (newFiles.length < state.files.length && state.assetId) {
        // Abort any in-progress upload
        cancel();
        resetUpload();
        dispatch({ type: 'SET_UPLOADING', payload: false });

        // Delete asset record
        deleteAssetMutation.mutate(state.assetId);
        dispatch({ type: 'SET_ASSET_ID', payload: null });

        // Clear preview
        if (state.previewUrl) {
          revokeUrl(state.previewUrl);
          dispatch({ type: 'SET_PREVIEW_URL', payload: undefined });
        }

        dispatch({ type: 'SET_FILES', payload: newFiles });
      }
    },
    [
      state.files.length,
      state.assetId,
      cancel,
      resetUpload,
      deleteAssetMutation,
      state.previewUrl,
      revokeUrl,
      createUrl,
    ]
  );

  /**
   * Handle replace button click
   */
  const handleReplace = useCallback(() => {
    // First set the UI state to show the uploader
    dispatch({ type: 'PREPARE_REPLACE' });
  }, []);

  const handleCropComplete = useCallback(
    async (croppedFile: File) => {
      if (state.previewUrl) {
        revokeUrl(state.previewUrl);
      }

      const filePreviewUrl = createUrl(croppedFile);
      dispatch({ type: 'SET_PREVIEW_URL', payload: filePreviewUrl });

      dispatch({ type: 'SET_FILES', payload: [croppedFile] });

      dispatch({ type: 'RESET_CROPPING' });

      await uploadFile(croppedFile);
    },
    [uploadFile, state.previewUrl, createUrl, revokeUrl]
  );

  /**
   * Handle crop cancellation
   */
  const handleCropCancel = useCallback(() => {
    if (state.croppingSrc) {
      revokeUrl(state.croppingSrc);
    }
    dispatch({ type: 'RESET_CROPPING' });
    dispatch({ type: 'SET_FILES', payload: [] });
  }, [state.croppingSrc, revokeUrl]);

  if (state.croppingFile && state.croppingSrc) {
    return (
      <ImageCropper
        src={state.croppingSrc}
        originalFile={state.croppingFile}
        aspect={16 / 9}
        targetWidth={1280}
        targetHeight={720}
        outputFormat="webp"
        title="Crop Thumbnail"
        description="Crop your thumbnail to the desired size."
        confirmText="Crop & Upload"
        onCancel={handleCropCancel}
        onComplete={handleCropComplete}
      />
    );
  }

  if (!state.showUploader && state.previewUrl) {
    return (
      <div className={className}>
        <div className="relative mb-4 overflow-hidden rounded-md border">
          <div className="relative aspect-video w-full">
            {state.isImageLoading && (
              <div className="absolute inset-0 animate-pulse bg-muted" />
            )}
            <Image
              alt={`Thumbnail for ${courseTitle}`}
              className="h-auto w-full object-cover"
              height={360}
              src={state.previewUrl}
              width={640}
              onError={() => {
                dispatch({ type: 'SET_IMAGE_LOADING', payload: false });
                toast.error('Failed to load thumbnail image');
              }}
              onLoad={() =>
                dispatch({ type: 'SET_IMAGE_LOADING', payload: false })
              }
              priority
            />
          </div>
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity hover:bg-black/50 hover:opacity-100">
            <Button
              className="flex items-center gap-2"
              onClick={handleReplace}
              size="sm"
              variant="secondary"
              disabled={
                disabled ||
                state.isUploading ||
                thumbnailUploadMutation.isPending ||
                confirmUploadMutation.isPending
              }
            >
              <PenLine className="h-4 w-4" />
              Replace
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Render the uploader
  return (
    <div className={className}>
      <FileUpload
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={
          disabled ||
          state.isUploading ||
          thumbnailUploadMutation.isPending ||
          confirmUploadMutation.isPending
        }
        maxFiles={1}
        multiple={false}
        onFileReject={handleFileReject}
        onFileValidate={validateFile}
        onValueChange={handleFilesChange}
        value={state.files}
        className="w-full"
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-sm">Drag & drop thumbnail here</p>
            <p className="text-muted-foreground text-xs">
              JPG, PNG, WebP or GIF up to 5MB (will be optimized to WebP)
            </p>
            <FileUploadTrigger asChild>
              <Button className="mt-2 w-fit" size="sm" variant="outline">
                Browse files
              </Button>
            </FileUploadTrigger>
          </div>
        </FileUploadDropzone>
        <FileUploadList>
          {state.files.map((file, idx) => (
            <FileUploadItem key={idx} value={file}>
              <div className="flex w-full items-center gap-2">
                <FileUploadItemPreview />
                <FileUploadItemMetadata />
                {state.isUploading ? (
                  <div className="flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground text-xs">
                      {state.uploadProgress < 100
                        ? `${state.uploadProgress}%`
                        : 'Processing...'}
                    </span>
                  </div>
                ) : (
                  <FileUploadItemDelete asChild>
                    <Button
                      aria-label="Remove file"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      size="icon"
                      variant="ghost"
                    >
                      <span className="sr-only">Remove file</span>
                      <svg
                        fill="none"
                        height="16"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                        width="16"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </Button>
                  </FileUploadItemDelete>
                )}
              </div>
              {state.isUploading && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all duration-300 ease-in-out"
                    style={{ width: `${state.uploadProgress}%` }}
                  />
                </div>
              )}
            </FileUploadItem>
          ))}
        </FileUploadList>
      </FileUpload>
    </div>
  );
}
