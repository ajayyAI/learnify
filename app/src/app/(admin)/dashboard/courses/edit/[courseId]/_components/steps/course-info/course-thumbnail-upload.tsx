'use client';

import ImageCropper from '@/components/global/image-cropper';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';
import {
  AlertCircle,
  CheckCircle,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';
import { validateImageFile } from '../../utils/file-validation';

const CourseThumbnailUpload: React.FC = () => {
  const { form, assetManager } = useCourseForm();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [cropperFile, setCropperFile] = useState<File | null>(null);
  const [cropperSrc, setCropperSrc] = useState<string | null>(null);

  // Watch the thumbnail value so we can react at the top-level
  const thumbnailValue = useWatch({
    control: form.control,
    name: 'courseInfo.thumbnail',
  });

  // Get pending asset state
  const pendingThumbnail = assetManager.state.pendingAssets.get('thumbnail');

  // Update preview whenever the form value changes
  useEffect(() => {
    try {
      if (thumbnailValue) {
        if (thumbnailValue instanceof File) {
          const url = URL.createObjectURL(thumbnailValue);
          setPreview(url);
          return () => URL.revokeObjectURL(url);
        }

        if (typeof thumbnailValue === 'string') {
          setPreview(thumbnailValue);
        }

        if (typeof thumbnailValue === 'object' && thumbnailValue.url) {
          setPreview(thumbnailValue.url);
        }
      } else {
        setPreview(null);
      }
    } catch (_error) {
      form.setValue('courseInfo.thumbnail', null);
      setPreview(null);
      setUploadError('Failed to load image. Please upload again.');
    }
  }, [thumbnailValue, form]);

  const getUploadStatus = () => {
    if (!pendingThumbnail) return null;

    switch (pendingThumbnail.status) {
      case 'creating':
        return {
          text: 'Creating asset record...',
          icon: <Loader2 className="animate-spin" size={16} />,
        };
      case 'uploading':
        return {
          text: `Uploading... ${pendingThumbnail.progress || 0}%`,
          icon: <Loader2 className="animate-spin" size={16} />,
        };
      case 'confirming':
        return {
          text: 'Confirming upload...',
          icon: <Loader2 className="animate-spin" size={16} />,
        };
      case 'ready':
        return {
          text: 'Ready',
          icon: <CheckCircle size={16} className="text-green-500" />,
        };
      case 'error':
        return {
          text: `Error: ${pendingThumbnail.error}`,
          icon: <AlertCircle size={16} className="text-red-500" />,
        };
      default:
        return null;
    }
  };

  return (
    <FormField
      control={form.control}
      name="courseInfo.thumbnail"
      render={({ field }) => {
        const handleFileSelect = async (file: File) => {
          setUploadError('');

          // Validate file type/size only (not dimensions)
          const validation = validateImageFile(file);
          if (!validation.isValid) {
            setUploadError(validation.error || 'Invalid file');
            return;
          }

          // Prepare for cropping
          const reader = new FileReader();
          reader.onload = (e) => {
            setCropperFile(file);
            setCropperSrc(e.target?.result as string);
            setShowCropper(true);
          };
          reader.onerror = () => {
            setUploadError('Failed to load image for cropping.');
          };
          reader.readAsDataURL(file);
        };

        const handleRemoveImage = () => {
          // If it's an existing asset, mark for deletion
          if (
            thumbnailValue &&
            typeof thumbnailValue === 'object' &&
            !(thumbnailValue instanceof File) &&
            'id' in thumbnailValue &&
            thumbnailValue.id
          ) {
            assetManager.markAssetForDeletion(thumbnailValue.id);
          }

          field.onChange(null);
          assetManager.clearPendingAsset('thumbnail');
          setPreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        };

        const uploadStatus = getUploadStatus();

        return (
          <FormSection
            title="Course Thumbnail"
            icon={<ImageIcon size={20} />}
            className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
          >
            <FormItem>
              <FormLabel className="sr-only font-medium text-foreground">
                Thumbnail Image
              </FormLabel>
              <FormControl>
                <div>
                  {preview ? (
                    <div className="space-y-4">
                      <div className="group relative">
                        <Image
                          src={preview}
                          alt="Course thumbnail preview"
                          width={1280}
                          height={720}
                          className="h-48 w-full rounded-xl border-2 object-cover"
                          onError={() => {
                            setPreview(null);
                            field.onChange(null);
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={handleRemoveImage}
                            className="rounded-xl"
                            disabled={assetManager.state.isProcessing}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>

                      {/* Upload Status */}
                      {uploadStatus && (
                        <div className="flex items-center space-x-2 rounded-xl border bg-background/50 p-3">
                          {uploadStatus.icon}
                          <span className="text-sm">{uploadStatus.text}</span>
                        </div>
                      )}

                      {/* Progress Bar */}
                      {pendingThumbnail?.status === 'uploading' &&
                        pendingThumbnail.progress && (
                          <Progress
                            value={pendingThumbnail.progress}
                            className="w-full"
                          />
                        )}

                      <Button
                        type="button"
                        variant="outline"
                        className="w-full rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 hover:bg-background"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={assetManager.state.isProcessing}
                      >
                        Change Image
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={`w-full cursor-pointer rounded-xl border-2 border-dashed p-8 text-center backdrop-blur-sm transition-all duration-200 ${
                        isDragOver
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-background/30 hover:border-primary/50 hover:bg-background/50'
                      } ${assetManager.state.isProcessing ? 'cursor-not-allowed opacity-50' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (!assetManager.state.isProcessing) {
                          setIsDragOver(true);
                        }
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        if (
                          !assetManager.state.isProcessing &&
                          e.dataTransfer.files?.[0]
                        ) {
                          handleFileSelect(e.dataTransfer.files[0]);
                        }
                      }}
                      onClick={() => {
                        if (!assetManager.state.isProcessing) {
                          fileInputRef.current?.click();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (
                          (e.key === 'Enter' || e.key === ' ') &&
                          !assetManager.state.isProcessing
                        ) {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      disabled={assetManager.state.isProcessing}
                    >
                      <div className="flex flex-col items-center space-y-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
                          <Upload size={24} className="text-primary" />
                        </div>
                        <div>
                          <p className="mb-1 font-medium text-foreground">
                            Upload course thumbnail
                          </p>
                          <p className="text-muted-foreground text-sm">
                            Drag and drop or click to browse
                          </p>
                        </div>
                      </div>
                    </button>
                  )}
                  {showCropper && cropperFile && cropperSrc && (
                    <ImageCropper
                      src={cropperSrc}
                      originalFile={cropperFile}
                      aspect={16 / 9}
                      targetWidth={1280}
                      targetHeight={720}
                      outputFormat="webp"
                      quality={0.85}
                      fallbackQuality={0.75}
                      maxSizeBytes={5 * 1024 * 1024} // 5MB
                      title="Crop Thumbnail"
                      description="Crop your image to 1280x720 (16:9) for best results."
                      onCancel={() => {
                        setShowCropper(false);
                        setCropperFile(null);
                        setCropperSrc(null);
                      }}
                      onComplete={(croppedFile) => {
                        setShowCropper(false);
                        setCropperFile(null);
                        setCropperSrc(null);
                        // Set cropped file as thumbnail
                        field.onChange(croppedFile);
                        assetManager.setPendingAsset('thumbnail', croppedFile);
                      }}
                    />
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (
                        e.target.files?.[0] &&
                        !assetManager.state.isProcessing
                      ) {
                        handleFileSelect(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    disabled={assetManager.state.isProcessing}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>

            {uploadError && (
              <div className="mt-4 flex items-center space-x-2 rounded-xl border-2 border-destructive/20 bg-destructive/10 p-4 backdrop-blur-sm">
                <AlertCircle size={14} className="text-destructive" />
                <p className="text-destructive text-sm">{uploadError}</p>
              </div>
            )}

            <div className="mt-6 rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
              <h4 className="mb-3 font-medium text-foreground text-sm">
                Image Guidelines
              </h4>
              <ul className="list-inside list-disc space-y-1 text-muted-foreground text-xs">
                <li>Recommended size: 1280x720 pixels (16:9)</li>
                <li>File formats: JPG, PNG, WebP</li>
                <li>Maximum file size: 5MB</li>
              </ul>
            </div>

            <div className="mt-4 rounded-xl border-2 bg-accent/10 p-4 backdrop-blur-sm">
              <div className="flex items-start space-x-2">
                <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
                <div>
                  <h4 className="mb-1 font-medium text-sm text-yellow-600">
                    Pro Tip
                  </h4>
                  <p className="text-muted-foreground text-xs">
                    Use bright, high-contrast images to attract more students.
                    Upload will happen when you save the course.
                  </p>
                </div>
              </div>
            </div>
          </FormSection>
        );
      }}
    />
  );
};

export default CourseThumbnailUpload;
