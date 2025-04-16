'use client';

import { useS3Upload } from '@/hooks/upload';
import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { CheckCircle, File, Upload, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import type * as React from 'react';

export interface FileValidationOptions {
  /**
   * Maximum file size in bytes
   */
  maxSizeBytes?: number;
  /**
   * Allowed file types (MIME types)
   */
  allowedTypes?: string[];
  /**
   * Custom validation function
   */
  customValidator?: (file: File) => { valid: boolean; message?: string };
}

export interface FileUploadProps {
  /**
   * ID for the file input element
   */
  id?: string;
  /**
   * Label for the file input
   */
  label?: string;
  /**
   * Description text for the file input
   */
  description?: string;
  /**
   * Placeholder text for the file input
   */
  placeholder?: string;
  /**
   * File validation options
   */
  validationOptions?: FileValidationOptions;
  /**
   * Function to get upload URL and metadata
   */
  getUploadDetails: (file: File) => Promise<{
    uploadUrl: string;
    assetId: string;
    expiresAt?: string;
    [key: string]: unknown;
  }>;
  /**
   * Function to confirm upload completion
   */
  confirmUpload?: (assetId: string) => Promise<unknown>;
  /**
   * Called when file is selected but before upload
   */
  onFileSelect?: (file: File) => void;
  /**
   * Called when upload is successful
   */
  onUploadSuccess?: (data: { assetId: string; [key: string]: unknown }) => void;
  /**
   * Called when upload is confirmed
   */
  onConfirmSuccess?: (data: unknown) => void;
  /**
   * Called when upload fails
   */
  onUploadError?: (error: Error) => void;
  /**
   * Custom headers for upload request
   */
  uploadHeaders?: Record<string, string>;
  /**
   * Whether to show the file preview
   */
  showPreview?: boolean;
  /**
   * Whether to auto-upload on file select
   */
  autoUpload?: boolean;
  /**
   * Custom icon component
   */
  icon?: React.ReactNode;
  /**
   * CSS class for the container
   */
  className?: string;
  /**
   * Whether to disable the upload button
   */
  disabled?: boolean;
  /**
   * Whether to show the cancel button
   */
  showCancelButton?: boolean;
  /**
   * Called when cancel button is clicked
   */
  onCancel?: () => void;
  /**
   * Accept attribute for file input
   */
  accept?: string;
}

export interface UploadData {
  assetId: string;
  uploadUrl: string;
  expiresAt?: string;
  [key: string]: unknown;
}

/**
 * Reusable file upload component that handles file selection, validation,
 * upload to pre-signed URL, and confirmation.
 */
export function FileUpload({
  id = 'file-upload',
  label = 'Upload a file',
  description = 'Select a file to upload',
  validationOptions = {},
  getUploadDetails,
  confirmUpload,
  onFileSelect,
  onUploadSuccess,
  onConfirmSuccess,
  onUploadError,
  uploadHeaders,
  showPreview = true,
  autoUpload = false,
  icon = <Upload className="h-6 w-6 text-muted-foreground" />,
  className = '',
  disabled = false,
  showCancelButton = true,
  onCancel,
  accept,
}: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploadData, setUploadData] = useState<UploadData | null>(null);
  const [error, setError] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const { uploadState, uploadToSignedUrl, reset } = useS3Upload({
    headers: uploadHeaders,
    autoHandleErrors: false,
    onSuccess: () => handleUploadSuccess(),
    onError: (error) => {
      setError(`Upload failed: ${error.message}`);
      setIsUploading(false);
      if (onUploadError) {
        onUploadError(error);
      }
    },
  });

  const validateFile = (file: File): { valid: boolean; message?: string } => {
    const { maxSizeBytes, allowedTypes, customValidator } = validationOptions;

    // Custom validation
    if (customValidator) {
      const result = customValidator(file);
      if (!result.valid) {
        return result;
      }
    }

    // Size validation
    if (maxSizeBytes && file.size > maxSizeBytes) {
      const maxSizeMB = maxSizeBytes / (1024 * 1024);
      return {
        valid: false,
        message: `File size must be less than ${maxSizeMB} MB`,
      };
    }

    // Type validation
    if (
      allowedTypes &&
      allowedTypes.length > 0 &&
      !allowedTypes.includes(file.type)
    ) {
      return {
        valid: false,
        message: `File type must be one of: ${allowedTypes.join(', ')}`,
      };
    }

    return { valid: true };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate the file
    const validation = validateFile(selectedFile);
    if (!validation.valid) {
      setError(validation.message || 'Invalid file');
      return;
    }

    setFile(selectedFile);
    setError('');

    if (onFileSelect) {
      onFileSelect(selectedFile);
    }

    if (autoUpload) {
      handleUpload(selectedFile);
    }
  };

  const handleUpload = useCallback(
    async (selectedFile?: File) => {
      const fileToUpload = selectedFile || file;
      if (!fileToUpload) {
        setError('Please select a file');
        return;
      }

      try {
        setIsUploading(true);
        setError('');

        // Get upload URL and metadata
        const uploadDetails = await getUploadDetails(fileToUpload);
        setUploadData(uploadDetails);

        // Upload the file to the signed URL
        await uploadToSignedUrl(fileToUpload, uploadDetails.uploadUrl);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error occurred';
        setError(`Failed to initiate upload: ${errorMessage}`);
        setIsUploading(false);
        toast.error('Upload failed', {
          description: errorMessage,
        });

        if (onUploadError && error instanceof Error) {
          onUploadError(error);
        }
      }
    },
    [file, getUploadDetails, uploadToSignedUrl, onUploadError]
  );

  const handleUploadSuccess = useCallback(async () => {
    if (!uploadData?.assetId) return;

    if (onUploadSuccess) {
      onUploadSuccess(uploadData);
    }

    // If no confirmation is needed, we're done
    if (!confirmUpload) {
      setIsCompleted(true);
      return;
    }

    try {
      setIsConfirming(true);
      // Confirm the upload with the API
      const result = await confirmUpload(uploadData.assetId);
      setIsConfirming(false);
      setIsCompleted(true);

      if (onConfirmSuccess) {
        onConfirmSuccess(result);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error occurred';
      setError(`Failed to confirm upload: ${errorMessage}`);
      setIsConfirming(false);
      toast.error('Upload confirmation failed', {
        description: errorMessage,
      });
    }
  }, [uploadData, confirmUpload, onUploadSuccess, onConfirmSuccess]);

  const handleCancel = useCallback(() => {
    reset();
    setFile(null);
    setUploadData(null);
    setIsUploading(false);
    setIsConfirming(false);
    setIsCompleted(false);
    setError('');

    if (onCancel) {
      onCancel();
    }
  }, [reset, onCancel]);

  const renderFileUploader = () => (
    <div className="flex flex-col items-center justify-center rounded-md border-2 border-muted-foreground/25 border-dashed p-6">
      {icon}
      <p className="mb-1 font-medium text-sm">{label}</p>
      <p className="mb-4 text-muted-foreground text-xs">{description}</p>
      <input
        type="file"
        id={id}
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled || isUploading || isConfirming}
      />
      <Button
        className="mt-4 w-full"
        onClick={() => document.getElementById(id)?.click()}
        size="sm"
        variant="outline"
        disabled={disabled || isUploading || isConfirming}
      >
        Select File
      </Button>
      {error && <p className="mt-2 text-destructive text-sm">{error}</p>}
    </div>
  );

  const renderFilePreview = () => (
    <div className="rounded-md border p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center">
          <div className="mr-2 flex h-8 w-8 items-center justify-center rounded-full bg-muted">
            <File className="h-4 w-4 text-foreground" />
          </div>
          <div>
            <p className="font-medium text-sm">{file?.name}</p>
            <p className="text-muted-foreground text-xs">
              {file ? (file.size / (1024 * 1024)).toFixed(2) : 0} MB
            </p>
          </div>
        </div>
        {!isUploading && !isConfirming && !isCompleted && showCancelButton && (
          <Button
            className="border border-white/10"
            onClick={() => {
              setFile(null);
              setError('');
            }}
            size="sm"
            variant="ghost"
            disabled={disabled}
          >
            <X size={16} />
          </Button>
        )}
        {isCompleted && <CheckCircle className="h-5 w-5 text-green-500" />}
      </div>

      {uploadState.status === 'uploading' && (
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-medium text-xs">Uploading...</span>
            <span className="text-xs">{uploadState.progress}%</span>
          </div>
          <Progress className="h-2" value={uploadState.progress} />
        </div>
      )}

      {uploadState.status === 'success' && isConfirming && (
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-medium text-xs">Processing file...</span>
          </div>
          <Progress className="h-2" value={100} />
        </div>
      )}

      {error && <p className="mt-2 text-destructive text-sm">{error}</p>}

      {!isUploading && !isConfirming && !isCompleted && (
        <Button
          className="mt-4 w-full"
          onClick={() => handleUpload()}
          size="sm"
          variant="default"
          disabled={disabled}
        >
          <Upload className="mr-2" size={16} /> Upload File
        </Button>
      )}

      {isCompleted && showCancelButton && (
        <div className="mt-4 flex justify-end">
          <Button
            onClick={handleCancel}
            size="sm"
            variant="outline"
            disabled={disabled}
          >
            Upload Another
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className={className}>
      {showPreview && file ? renderFilePreview() : renderFileUploader()}
    </div>
  );
}
