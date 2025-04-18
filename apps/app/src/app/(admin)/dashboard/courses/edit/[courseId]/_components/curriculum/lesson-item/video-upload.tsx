'use client';

import { useVideoUploadProcess } from '@/hooks/assets';
import { useDeleteAsset } from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import type { VideoUploadRequest } from '@/services';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  FileUploadTrigger,
} from '@learnify/design-system/components/ui/file-upload';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Play, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { VideoStatusDisplay } from './video-status-display';

export interface VideoUploadProps {
  lessonId: string;
  lessonTitle?: string;
  onComplete?: (data: { assetId: string }) => void;
  className?: string;
  disabled?: boolean;
  validationOptions?: {
    maxSizeBytes?: number;
    allowedTypes?: string[];
    customValidator?: (file: File) => { valid: boolean; message?: string };
  };
}

type VideoState = {
  files: File[];
  assetId: string | null;
  uploadComplete: boolean;
  isProcessing: boolean;
};

type VideoAction =
  | { type: 'SET_FILES'; payload: File[] }
  | { type: 'SET_ASSET_ID'; payload: string | null }
  | { type: 'SET_UPLOAD_COMPLETE'; payload: boolean }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'RESET' };

function videoReducer(state: VideoState, action: VideoAction): VideoState {
  switch (action.type) {
    case 'SET_FILES':
      return { ...state, files: action.payload };
    case 'SET_ASSET_ID':
      return { ...state, assetId: action.payload };
    case 'SET_UPLOAD_COMPLETE':
      return { ...state, uploadComplete: action.payload };
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    case 'RESET':
      return {
        files: [],
        assetId: null,
        uploadComplete: false,
        isProcessing: false,
      };
    default:
      return state;
  }
}

/**
 * Production-ready video upload component using design-system FileUpload.
 */
export function VideoUpload({
  lessonId,
  lessonTitle = '',
  className = '',
  disabled = false,
  validationOptions = {},
  onComplete,
}: VideoUploadProps) {
  const initialState: VideoState = {
    files: [],
    assetId: null,
    uploadComplete: false,
    isProcessing: false,
  };

  const [state, dispatch] = useReducer(videoReducer, initialState);
  const { uploadVideo, isUploading } = useVideoUploadProcess();
  const { uploadToSignedUrl, reset, cancel, uploadState } = useS3Upload();
  const deleteAssetMutation = useDeleteAsset();

  const defaultValidation = useMemo(
    () => ({
      maxSizeBytes: 3 * 1024 * 1024 * 1024, // 3GB
      allowedTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/avi'],
      ...validationOptions,
    }),
    [validationOptions]
  );

  // Automatically notify parent when upload is complete
  useEffect(() => {
    if (state.uploadComplete && state.assetId && onComplete) {
      // Small delay to allow UI to show processing state before transition
      const timer = setTimeout(() => {
        onComplete({ assetId: state.assetId as string });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.uploadComplete, state.assetId, onComplete]);

  const validateFile = useCallback(
    (file: File): string | null => {
      if (
        defaultValidation.maxSizeBytes &&
        file.size > defaultValidation.maxSizeBytes
      ) {
        return `File size exceeds ${(defaultValidation.maxSizeBytes / (1024 * 1024)).toFixed(0)} MB`;
      }
      if (
        defaultValidation.allowedTypes &&
        !defaultValidation.allowedTypes.includes(file.type)
      ) {
        return `File type ${file.type} is not allowed`;
      }
      if (defaultValidation.customValidator) {
        const { valid, message } = defaultValidation.customValidator(file);
        if (!valid) {
          return message ?? 'Invalid file';
        }
      }
      return null;
    },
    [defaultValidation]
  );

  const handleUpload = useCallback(
    async (
      uploadFiles: File[],
      {
        onProgress,
        onSuccess,
        onError,
      }: {
        onProgress: (file: File, progress: number) => void;
        onSuccess: (file: File) => void;
        onError: (file: File, error: Error) => void;
      }
    ) => {
      for (const file of uploadFiles) {
        try {
          const resp = await uploadVideo({
            lessonId,
            fileName: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
            altText: `Video for ${lessonTitle}`,
          } as VideoUploadRequest);

          // Store assetId for potential cancellation
          dispatch({ type: 'SET_ASSET_ID', payload: resp.assetId });

          // Upload file to S3 using signed URL with progress callbacks
          await uploadToSignedUrl(file, resp.uploadUrl, {
            onProgress: (pct) => onProgress(file, pct),
            onError: (err) => onError(file, err),
            onSuccess: () => {
              // Video upload is complete, server will process it via webhooks
              toast.success(
                'Video uploaded successfully. Processing will continue in the background.'
              );
              dispatch({ type: 'SET_UPLOAD_COMPLETE', payload: true });
              dispatch({ type: 'SET_PROCESSING', payload: true });
              onSuccess(file);
            },
          });

          reset();
        } catch (err) {
          const error = err instanceof Error ? err : new Error('Upload error');
          onError(file, error);
          toast.error(error.message);
        }
      }
    },
    [lessonId, lessonTitle, uploadVideo, uploadToSignedUrl, reset]
  );

  const handleFileReject = useCallback((_file: File, message: string) => {
    toast.error(message);
  }, []);

  const handleFilesChange = useCallback(
    (newFiles: File[]) => {
      if (newFiles.length < state.files.length && state.assetId) {
        // Abort and reset upload
        cancel();
        reset();
        // Delete asset record
        deleteAssetMutation.mutate(state.assetId);
        dispatch({ type: 'SET_ASSET_ID', payload: null });
      }
      dispatch({ type: 'SET_FILES', payload: newFiles });
    },
    [state.files.length, state.assetId, cancel, reset, deleteAssetMutation]
  );

  // Show processing state after upload
  if (state.uploadComplete || state.isProcessing) {
    return (
      <div className={className}>
        <VideoStatusDisplay
          status="processing"
          fileName={state.files[0]?.name}
          uploadDate="Just now"
        />
      </div>
    );
  }

  // Show uploader
  return (
    <div className={className}>
      <FileUpload
        accept="video/mp4,video/webm,video/quicktime,video/avi"
        className="w-full"
        disabled={disabled || isUploading || uploadState.isUploading}
        maxFiles={1}
        multiple={false}
        onFileReject={handleFileReject}
        onFileValidate={validateFile}
        onUpload={handleUpload}
        onValueChange={handleFilesChange}
        value={state.files}
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <Play className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-sm">Drag & drop video here</p>
            <p className="text-muted-foreground text-xs">
              MP4, WebM, QuickTime or AVI up to 3GB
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
                <FileUploadItemDelete asChild>
                  <Button size="icon" variant="destructive">
                    <X />
                  </Button>
                </FileUploadItemDelete>
              </div>
              <FileUploadItemProgress />
            </FileUploadItem>
          ))}
        </FileUploadList>
      </FileUpload>
    </div>
  );
}
