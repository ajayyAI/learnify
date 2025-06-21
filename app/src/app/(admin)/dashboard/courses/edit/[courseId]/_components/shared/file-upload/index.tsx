'use client';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  CheckCircle,
  FileIcon,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useState } from 'react';

// ===================== TYPES =====================

interface UploadedFile {
  id: string;
  file: File;
  url?: string;
  uploadProgress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

interface FileUploadProps {
  accept?: string;
  maxSize?: number; // in bytes
  maxFiles?: number;
  multiple?: boolean;
  onFilesChange: (files: UploadedFile[]) => void;
  disabled?: boolean;
  className?: string;
  uploadEndpoint?: string;
  existingFiles?: UploadedFile[];
}

// ===================== HELPERS =====================

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const validateFile = (file: File, maxSize: number, accept?: string) => {
  if (maxSize && file.size > maxSize) {
    return `File size exceeds ${formatFileSize(maxSize)}`;
  }

  if (accept) {
    const acceptedTypes = accept.split(',').map((type) => type.trim());
    const fileType = file.type;
    const fileExtension = `.${file.name.split('.').pop()?.toLowerCase()}`;

    const isAccepted = acceptedTypes.some((type) => {
      if (type.startsWith('.')) {
        return type === fileExtension;
      }
      if (type.includes('/*')) {
        return fileType.startsWith(type.replace('/*', ''));
      }
      return type === fileType;
    });

    if (!isAccepted) {
      return `File type not accepted. Accepted types: ${accept}`;
    }
  }

  return null;
};

// Mock upload function - replace with your actual upload service
const uploadFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<{ url: string }> => {
  return new Promise((resolve, reject) => {
    // Simulate upload progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        onProgress(progress);

        // Simulate success/failure
        if (Math.random() > 0.1) {
          // 90% success rate
          resolve({ url: URL.createObjectURL(file) });
        } else {
          reject(new Error('Upload failed'));
        }
      } else {
        onProgress(progress);
      }
    }, 200);
  });
};

// ===================== COMPONENT =====================

export const FileUpload: React.FC<FileUploadProps> = ({
  accept = '*/*',
  maxSize = 100 * 1024 * 1024, // 100MB default
  maxFiles = 10,
  multiple = false,
  onFilesChange,
  disabled = false,
  className,
  uploadEndpoint,
  existingFiles = [],
}) => {
  const [files, setFiles] = useState<UploadedFile[]>(existingFiles);
  const [isDragOver, setIsDragOver] = useState(false);

  const updateFiles = useCallback(
    (updater: UploadedFile[] | ((prev: UploadedFile[]) => UploadedFile[])) => {
      const newFiles = typeof updater === 'function' ? updater(files) : updater;
      setFiles(newFiles);
      onFilesChange(newFiles);
    },
    [onFilesChange, files]
  );

  const processFiles = async (fileList: FileList) => {
    const newFiles: UploadedFile[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];

      // Validate file
      const validationError = validateFile(file, maxSize, accept);
      if (validationError) {
        toast({
          title: 'File validation error',
          description: `${file.name}: ${validationError}`,
          variant: 'destructive',
        });
        continue;
      }

      // Check file limit
      if (!multiple && files.length + newFiles.length >= 1) {
        toast({
          title: 'File limit exceeded',
          description: 'Only one file is allowed',
          variant: 'destructive',
        });
        break;
      }

      if (files.length + newFiles.length >= maxFiles) {
        toast({
          title: 'File limit exceeded',
          description: `Maximum ${maxFiles} files allowed`,
          variant: 'destructive',
        });
        break;
      }

      const uploadedFile: UploadedFile = {
        id: `${Date.now()}-${i}`,
        file,
        uploadProgress: 0,
        status: 'pending',
      };

      newFiles.push(uploadedFile);
    }

    if (newFiles.length > 0) {
      const updatedFiles = [...files, ...newFiles];
      updateFiles(updatedFiles);

      // Start uploads
      for (const uploadedFile of newFiles) {
        uploadSingleFile(uploadedFile);
      }
    }
  };

  const uploadSingleFile = async (uploadedFile: UploadedFile) => {
    // Update status to uploading
    updateFiles((files: UploadedFile[]) =>
      files.map((f) =>
        f.id === uploadedFile.id ? { ...f, status: 'uploading' } : f
      )
    );

    try {
      const result = await uploadFile(uploadedFile.file, (progress) => {
        updateFiles((files: UploadedFile[]) =>
          files.map((f) =>
            f.id === uploadedFile.id ? { ...f, uploadProgress: progress } : f
          )
        );
      });

      // Update status to completed
      updateFiles((files: UploadedFile[]) =>
        files.map((f) =>
          f.id === uploadedFile.id
            ? { ...f, status: 'completed', url: result.url }
            : f
        )
      );

      toast({
        title: 'Upload successful',
        description: `${uploadedFile.file.name} uploaded successfully`,
      });
    } catch (error) {
      // Update status to error
      updateFiles((files: UploadedFile[]) =>
        files.map((f) =>
          f.id === uploadedFile.id
            ? {
                ...f,
                status: 'error',
                error: error instanceof Error ? error.message : 'Upload failed',
              }
            : f
        )
      );

      toast({
        title: 'Upload failed',
        description: `Failed to upload ${uploadedFile.file.name}`,
        variant: 'destructive',
      });
    }
  };

  const removeFile = (id: string) => {
    const newFiles = files.filter((f) => f.id !== id);
    updateFiles(newFiles);
  };

  const retryUpload = (file: UploadedFile) => {
    uploadSingleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (!disabled && e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && e.target.files) {
      processFiles(e.target.files);
      // Reset input
      e.target.value = '';
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload Area */}
      <div
        className={cn(
          'rounded-lg border-2 border-dashed p-6 text-center transition-colors',
          {
            'border-primary bg-primary/5': isDragOver,
            'border-border hover:border-primary/50': !disabled && !isDragOver,
            'cursor-not-allowed border-muted bg-muted/50': disabled,
          }
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center space-y-2">
          <UploadCloud
            className={cn(
              'h-8 w-8',
              disabled ? 'text-muted-foreground/50' : 'text-muted-foreground'
            )}
          />
          <div>
            <p
              className={cn(
                'font-medium',
                disabled ? 'text-muted-foreground/50' : 'text-foreground'
              )}
            >
              {multiple ? 'Drop files here' : 'Drop file here'}
            </p>
            <p className="text-muted-foreground text-sm">or</p>
          </div>
          <div>
            <input
              type="file"
              accept={accept}
              multiple={multiple}
              onChange={handleFileChange}
              disabled={disabled}
              className="hidden"
              id="file-upload-input"
            />
            <label
              htmlFor="file-upload-input"
              className={cn(
                'cursor-pointer text-primary text-sm underline',
                disabled && 'cursor-not-allowed text-muted-foreground/50'
              )}
            >
              browse files
            </label>
          </div>
          <p className="text-muted-foreground text-xs">
            Max {formatFileSize(maxSize)} per file
            {multiple && ` • Up to ${maxFiles} files`}
          </p>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between rounded-lg border bg-background p-3"
            >
              <div className="flex min-w-0 flex-1 items-center space-x-3">
                <FileIcon
                  size={16}
                  className="flex-shrink-0 text-muted-foreground"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">
                    {file.file.name}
                  </p>
                  <div className="flex items-center space-x-2 text-muted-foreground text-xs">
                    <span>{formatFileSize(file.file.size)}</span>
                    {file.status === 'completed' && file.url && (
                      <>
                        <span>•</span>
                        <CheckCircle size={12} className="text-green-500" />
                        <span className="text-green-600">Uploaded</span>
                      </>
                    )}
                    {file.status === 'error' && (
                      <>
                        <span>•</span>
                        <AlertCircle size={12} className="text-destructive" />
                        <span className="text-destructive">Failed</span>
                      </>
                    )}
                  </div>
                  {file.status === 'uploading' && (
                    <Progress
                      value={file.uploadProgress}
                      className="mt-1 h-1"
                    />
                  )}
                </div>
              </div>

              <div className="ml-2 flex flex-shrink-0 items-center space-x-1">
                {file.status === 'error' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => retryUpload(file)}
                    className="h-8 w-8 p-0"
                  >
                    <UploadCloud size={14} />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(file.id)}
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;
