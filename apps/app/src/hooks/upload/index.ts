import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useRef, useState } from 'react';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

interface UploadOptions {
  /**
   * Headers to include in the upload request
   */
  headers?: Record<string, string>;
  /**
   * Timeout in milliseconds
   */
  timeout?: number;
  /**
   * Whether to automatically handle errors with toast messages
   */
  autoHandleErrors?: boolean;
  /**
   * Global success handler
   */
  onSuccess?: () => void;
  /**
   * Global error handler
   */
  onError?: (error: Error) => void;
  /**
   * Global progress callback 0-100
   */
  onProgress?: (percent: number) => void;
}

interface UploadState {
  /**
   * Current status of the upload
   */
  status: UploadStatus;
  /**
   * Progress percentage (0-100)
   */
  progress: number;
  /**
   * Error message if upload failed
   */
  error: string | null;
  /**
   * Whether the upload is currently in progress
   */
  isUploading: boolean;
}

interface UploadCallbacks {
  onProgress?: (percent: number) => void;
  onError?: (error: Error) => void;
  onSuccess?: () => void;
}

interface UseS3UploadResult {
  uploadState: UploadState;
  uploadToSignedUrl: (
    file: File,
    uploadUrl: string,
    callbacks?: UploadCallbacks
  ) => Promise<void>;
  reset: () => void;
  cancel: () => void;
}

/**
 * Hook for uploading files to pre-signed URLs with progress tracking
 */
export function useS3Upload(options: UploadOptions = {}): UseS3UploadResult {
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    error: null,
    isUploading: false,
  });

  const {
    headers = {},
    timeout = 30000,
    autoHandleErrors = true,
    onError,
    onSuccess,
    onProgress,
  } = options;

  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const reset = useCallback(() => {
    setUploadState({
      status: 'idle',
      progress: 0,
      error: null,
      isUploading: false,
    });
  }, []);

  const uploadToSignedUrl = useCallback(
    async (
      file: File,
      uploadUrl: string,
      callbacks: UploadCallbacks = {}
    ): Promise<void> => {
      try {
        const {
          onProgress: cbProgress,
          onError: cbError,
          onSuccess: cbSuccess,
        } = callbacks;

        // Reset state at the start of a new upload
        setUploadState({
          status: 'uploading',
          progress: 0,
          error: null,
          isUploading: true,
        });

        // Create XMLHttpRequest to track progress
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        // Set up a promise to handle the upload response
        const uploadPromise = new Promise<void>((resolve, reject) => {
          // Handle load completion
          // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              setUploadState((prev) => ({
                ...prev,
                status: 'success',
                progress: 100,
                isUploading: false,
              }));

              if (cbSuccess) cbSuccess();
              else if (onSuccess) onSuccess();
              resolve();
            } else {
              const errorMsg = `Upload failed with status: ${xhr.status}`;
              setUploadState((prev) => ({
                ...prev,
                status: 'error',
                error: errorMsg,
                isUploading: false,
              }));
              reject(new Error(errorMsg));
            }
          };

          // Handle errors
          xhr.onerror = () => {
            const errorMsg = 'Network error occurred during upload';
            setUploadState((prev) => ({
              ...prev,
              status: 'error',
              error: errorMsg,
              isUploading: false,
            }));
            const err = new Error(errorMsg);
            if (cbError) cbError(err);
            else if (onError) onError(err);
            reject(err);
          };

          // Handle abort (e.g., via cancel())
          xhr.onabort = () => {
            const errorMsg = 'Upload canceled';
            setUploadState((prev) => ({
              ...prev,
              status: 'idle',
              error: errorMsg,
              isUploading: false,
            }));
            const err = new Error(errorMsg);
            if (cbError) cbError(err);
            else if (onError) onError(err);
            reject(err);
          };

          // Handle timeout
          xhr.ontimeout = () => {
            const errorMsg = 'Upload timed out';
            setUploadState((prev) => ({
              ...prev,
              status: 'error',
              error: errorMsg,
              isUploading: false,
            }));
            const err = new Error(errorMsg);
            if (cbError) cbError(err);
            else if (onError) onError(err);
            reject(err);
          };

          // Track upload progress
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const percentComplete = Math.round(
                (event.loaded / event.total) * 100
              );
              setUploadState((prev) => ({
                ...prev,
                progress: percentComplete,
              }));
              if (cbProgress) cbProgress(percentComplete);
              else if (onProgress) onProgress(percentComplete);
            }
          };
        });

        // Configure request
        xhr.open('PUT', uploadUrl, true);
        xhr.timeout = timeout;

        // Set Content-Type header
        xhr.setRequestHeader('Content-Type', file.type);

        // Set any custom headers
        Object.entries(headers).forEach(([key, value]) => {
          if (key.toLowerCase() !== 'content-length') {
            xhr.setRequestHeader(key, value);
          }
        });

        // Start the upload
        xhr.send(file);

        // Wait for the upload to complete
        await uploadPromise;
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'An unknown error occurred during upload';

        // Update state with error
        setUploadState({
          status: 'error',
          progress: 0,
          error: errorMessage,
          isUploading: false,
        });

        // Handle errors with toast if auto handling is enabled
        if (autoHandleErrors) {
          toast.error('Upload failed', {
            description: errorMessage,
          });
        }

        // Call custom error handler if provided
        if (onError && error instanceof Error) {
          onError(error);
        }

        throw error;
      }
    },
    [autoHandleErrors, headers, timeout, onProgress, onError, onSuccess]
  );

  const cancel = useCallback(() => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      setUploadState((prev) => ({
        ...prev,
        status: 'idle',
        isUploading: false,
        error: 'Upload canceled',
      }));
    }
  }, []);

  return {
    uploadState,
    uploadToSignedUrl,
    reset,
    cancel,
  };
}
