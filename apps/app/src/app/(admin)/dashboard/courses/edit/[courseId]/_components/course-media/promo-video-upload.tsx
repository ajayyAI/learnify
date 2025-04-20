'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { useCoursePromoVideoUpload } from '@/hooks/assets';
import { useDeleteAsset } from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import type { CourseAssetUploadRequest } from '@/services';
import { Badge } from '@learnify/design-system/components/ui/badge';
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
import type { AssetStatus } from '@learnify/types';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  PenLine,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer } from 'react';

type PromoVideo = {
  id: string;
  fileName: string;
  mimeType: string;
  duration: number;
  status: AssetStatus;
  type: string;
  createdAt: string;
  muxPlaybackId: string | null;
};

export interface PromoVideoUploadProps {
  /** Course ID for promo video asset */
  courseId: string;
  /** Title used for alt text */
  courseTitle?: string;
  /** Called after upload complete */
  onComplete?: (data: { assetId: string }) => void;
  /** Container CSS class */
  className?: string;
  /** Disable interaction */
  disabled?: boolean;
  /** Current promo video data if exists */
  promoVideo?: PromoVideo;
  /** Custom validation rules */
  validationOptions?: {
    maxSizeBytes?: number;
    allowedTypes?: string[];
    customValidator?: (file: File) => { valid: boolean; message?: string };
  };
}

type VideoState = {
  files: File[];
  assetId: string | null;
  showUploader: boolean;
  uploadComplete: boolean;
  showPreview: boolean;
  isProcessing: boolean;
};

type VideoAction =
  | { type: 'SET_FILES'; payload: File[] }
  | { type: 'SET_ASSET_ID'; payload: string | null }
  | { type: 'SET_SHOW_UPLOADER'; payload: boolean }
  | { type: 'SET_UPLOAD_COMPLETE'; payload: boolean }
  | { type: 'SET_SHOW_PREVIEW'; payload: boolean }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'PREPARE_REPLACE' }
  | { type: 'RESET' };

function videoReducer(state: VideoState, action: VideoAction): VideoState {
  switch (action.type) {
    case 'SET_FILES':
      return { ...state, files: action.payload };
    case 'SET_ASSET_ID':
      return { ...state, assetId: action.payload };
    case 'SET_SHOW_UPLOADER':
      return { ...state, showUploader: action.payload };
    case 'SET_UPLOAD_COMPLETE':
      return { ...state, uploadComplete: action.payload };
    case 'SET_SHOW_PREVIEW':
      return { ...state, showPreview: action.payload };
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    case 'PREPARE_REPLACE':
      return {
        ...state,
        showUploader: true,
        files: [],
        uploadComplete: false,
        showPreview: false,
        isProcessing: false,
      };
    case 'RESET':
      return {
        files: [],
        assetId: null,
        showUploader: true,
        uploadComplete: false,
        showPreview: false,
        isProcessing: false,
      };
    default:
      return state;
  }
}

/**
 * Formats video duration in seconds to a readable format
 */
const formatDuration = (seconds?: number): string => {
  if (!seconds) return '0:00';

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

/**
 * Production-ready promo video upload component using design-system FileUpload.
 * Shows existing video if available with a replace option.
 */
export function PromoVideoUpload({
  courseId,
  courseTitle = '',
  className = '',
  disabled = false,
  validationOptions = {},
  onComplete,
  promoVideo,
}: PromoVideoUploadProps) {
  const initialState: VideoState = useMemo(() => {
    const status = promoVideo?.status || '';
    const isProcessing = status === 'PROCESSING' || status === 'PENDING';
    const hasPlaybackId = !!promoVideo?.muxPlaybackId;

    return {
      files: [],
      assetId: promoVideo?.id || null,
      showUploader: !promoVideo || (!hasPlaybackId && !isProcessing),
      uploadComplete: !!promoVideo,
      showPreview: false,
      isProcessing: isProcessing,
    };
  }, [promoVideo]);

  const [state, dispatch] = useReducer(videoReducer, initialState);

  const { mutateAsync: uploadPromoVideo, isPending: isUploading } =
    useCoursePromoVideoUpload({
      onSuccess: (data) => {
        // Store the asset ID and notify parent component
        dispatch({ type: 'SET_ASSET_ID', payload: data.assetId });
        if (onComplete) {
          onComplete(data);
        }
      },
    });

  const { uploadToSignedUrl, reset, cancel, uploadState } = useS3Upload();
  const deleteAssetMutation = useDeleteAsset();

  // Update state if promoVideo changes
  useEffect(() => {
    if (!promoVideo) return;

    // Skip updates if we're in replace mode
    if (state.showUploader) return;

    const status = promoVideo.status || '';
    const isProcessing = status === 'PROCESSING' || status === 'PENDING';
    const hasPlaybackId = !!promoVideo.muxPlaybackId;

    // Update processing state based on video status
    dispatch({ type: 'SET_PROCESSING', payload: isProcessing });

    // Only hide uploader if we have a playback ID or video is processing
    if (hasPlaybackId || isProcessing) {
      dispatch({ type: 'SET_SHOW_UPLOADER', payload: false });
    }

    // Set asset ID for potential operations
    dispatch({ type: 'SET_ASSET_ID', payload: promoVideo.id });
  }, [promoVideo, state.showUploader]);

  const defaultValidation = useMemo(
    () => ({
      maxSizeBytes: 1024 * 1024 * 1024, // 1GB
      allowedTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/avi'],
      ...validationOptions,
    }),
    [validationOptions]
  );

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
          const resp = await uploadPromoVideo({
            courseId,
            fileName: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
            altText: `Promo video for ${courseTitle}`,
          } as CourseAssetUploadRequest);

          // store assetId for potential cancellation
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
              dispatch({ type: 'SET_SHOW_UPLOADER', payload: false });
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
    [courseId, courseTitle, uploadPromoVideo, uploadToSignedUrl, reset]
  );

  const handleFileReject = useCallback((_file: File, message: string) => {
    toast.error(message);
  }, []);

  const handleFilesChange = useCallback(
    (newFiles: File[]) => {
      if (newFiles.length < state.files.length && state.assetId) {
        // abort and reset upload
        cancel();
        reset();
        // delete asset record
        deleteAssetMutation.mutate(state.assetId);
        dispatch({ type: 'SET_ASSET_ID', payload: null });
      }
      dispatch({ type: 'SET_FILES', payload: newFiles });
    },
    [state.files.length, state.assetId, cancel, reset, deleteAssetMutation]
  );

  const handleReplace = useCallback(() => {
    // Force reset all state to show uploader
    dispatch({ type: 'PREPARE_REPLACE' });

    // Reset upload state
    reset();

    // Clear any previous file selections
    dispatch({ type: 'SET_FILES', payload: [] });
  }, [reset]);

  // Render video content when available
  const renderVideoContent = () => {
    if (!promoVideo) {
      return (
        <div className="flex aspect-video items-center justify-center rounded-md border bg-muted p-4">
          <p className="text-center text-muted-foreground text-sm">
            No video content available
          </p>
        </div>
      );
    }

    // Extract video information
    const status = promoVideo.status || 'PROCESSING';
    const isReady = status === 'READY';
    const isFailed = status === 'FAILED';
    const isProcessing = status === 'PROCESSING' || status === 'PENDING';

    // Render video preview based on status
    if (isReady && promoVideo.muxPlaybackId) {
      return (
        <div className="rounded-md border p-4">
          <div className="mb-4">
            <div className="aspect-video w-full overflow-hidden rounded-md">
              <VideoPlayer
                title={promoVideo.fileName || 'Promo Video'}
                autoPlay={false}
                playbackId={promoVideo.muxPlaybackId}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-muted-foreground text-xs">
              <Calendar className="h-3 w-3" />
              <span>
                Uploaded{' '}
                {formatDistanceToNow(new Date(promoVideo.createdAt), {
                  addSuffix: true,
                })}
              </span>
              {promoVideo.duration && (
                <>
                  <span>•</span>
                  <span>{formatDuration(promoVideo.duration)}</span>
                </>
              )}
            </div>
            <Button
              className="gap-1"
              onClick={handleReplace}
              size="sm"
              variant="outline"
            >
              <PenLine className="h-3 w-3" />
              Replace
            </Button>
          </div>
        </div>
      );
    }

    if (isFailed) {
      return (
        <div className="rounded-md border p-4">
          <div className="mb-4">
            <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted p-4 text-center">
              <div>
                <AlertTriangle
                  size={24}
                  className="mx-auto mb-2 text-destructive"
                />
                <p className="font-medium text-sm">Video processing failed</p>
                <p className="mt-1 text-muted-foreground text-xs">
                  The video could not be processed.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-muted-foreground text-xs">
              <Calendar className="h-3 w-3" />
              <span>
                Uploaded{' '}
                {formatDistanceToNow(new Date(promoVideo.createdAt), {
                  addSuffix: true,
                })}
              </span>
            </div>
            <Button
              className="gap-1 border-red-200 text-red-500 hover:bg-red-50"
              onClick={handleReplace}
              size="sm"
              variant="outline"
            >
              <RefreshCw className="h-3 w-3" />
              Retry Upload
            </Button>
          </div>
        </div>
      );
    }

    // Processing state
    if (isProcessing) {
      return (
        <div className="rounded-md border p-4">
          <div className="mb-4">
            <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted">
              <div className="text-center">
                <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm">Processing video...</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Badge
                variant="outline"
                className="bg-yellow-100 text-xs text-yellow-800"
              >
                Processing
              </Badge>
              <span>•</span>
              <span>
                Uploaded{' '}
                {formatDistanceToNow(new Date(promoVideo.createdAt), {
                  addSuffix: true,
                })}
              </span>
            </div>
            <Button
              className="gap-1"
              onClick={handleReplace}
              size="sm"
              variant="outline"
            >
              <PenLine className="h-3 w-3" />
              Replace
            </Button>
          </div>
        </div>
      );
    }

    // Default fallback (should rarely happen)
    return (
      <div className="flex aspect-video items-center justify-center rounded-md border bg-muted p-4">
        <p className="text-center text-muted-foreground text-sm">
          Video status: {status}
        </p>
      </div>
    );
  };

  // Show processing state after upload or if existing video is processing
  if (
    (state.uploadComplete || state.isProcessing) &&
    !promoVideo?.muxPlaybackId
  ) {
    // For newly uploaded videos still processing
    if (state.files.length > 0) {
      return (
        <div className={className}>
          <div className="rounded-md border p-4">
            <div className="mb-4">
              <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted">
                <div className="text-center">
                  <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <p className="text-sm">Processing video...</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Badge
                  variant="outline"
                  className="bg-yellow-100 text-xs text-yellow-800"
                >
                  Processing
                </Badge>
                <span>•</span>
                <span>Uploaded just now</span>
                {state.files[0]?.name && (
                  <>
                    <span>•</span>
                    <span>{state.files[0].name}</span>
                  </>
                )}
              </div>
              <Button
                className="gap-1"
                onClick={handleReplace}
                size="sm"
                variant="outline"
              >
                <PenLine className="h-3 w-3" />
                Replace
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // For existing videos that are still processing
    if (promoVideo) {
      return <div className={className}>{renderVideoContent()}</div>;
    }
  }

  // Show existing video with replace option
  if (!state.showUploader && promoVideo) {
    return <div className={className}>{renderVideoContent()}</div>;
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
            <p className="font-medium text-sm">Drag & drop promo video here</p>
            <p className="text-muted-foreground text-xs">
              MP4, WebM, QuickTime or AVI up to 1GB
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
