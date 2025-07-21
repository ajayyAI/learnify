'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  CheckCircle,
  Film,
  Lightbulb,
  Loader2,
  Trash2,
  Video,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';
import { validateVideoFile } from '../../utils/file-validation';
import StatusIndicator from './status-indicator';

const PromotionalVideoUpload: React.FC = () => {
  const { form, assetManager } = useCourseForm();
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  // Watch the promo video value
  const promoVideoValue = useWatch({
    control: form.control,
    name: 'courseInfo.promoVideo',
  });

  // Get pending asset state
  const pendingPromoVideo = assetManager.state.pendingAssets.get('promoVideo');

  // Drag and drop handlers
  const handleFileDrop = (
    e: React.DragEvent<HTMLButtonElement>,
    // biome-ignore  lint/suspicious/noExplicitAny: no
    field: { value: any; onChange: (value: any) => void }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (
      !assetManager.state.isProcessing &&
      e.dataTransfer.files &&
      e.dataTransfer.files.length > 0
    ) {
      const file = e.dataTransfer.files[0];
      handleFileSelect(file, field);
    }
  };

  const handleDrag = (
    e: React.DragEvent<HTMLButtonElement>,
    active: boolean
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!assetManager.state.isProcessing) {
      setDragActive(active);
    }
  };

  const handleFileSelect = (
    file: File,
    // biome-ignore  lint/suspicious/noExplicitAny: no
    field: { onChange: (value: any) => void }
  ) => {
    // Clear previous validation errors
    setValidationError('');

    // Validate file
    const validation = validateVideoFile(file);
    if (!validation.isValid) {
      setValidationError(validation.error || 'Invalid file');
      return;
    }

    // Update form field and asset manager
    field.onChange(file);
    assetManager.setPendingAsset('promoVideo', file);
  };

  const getUploadStatus = () => {
    // Only show pending upload status (not processing status)
    if (pendingPromoVideo) {
      switch (pendingPromoVideo.status) {
        case 'creating':
          return {
            text: 'Creating asset record...',
            icon: <Loader2 className="animate-spin" size={16} />,
          };
        case 'uploading':
          return {
            text: `Uploading... ${pendingPromoVideo.progress || 0}%`,
            icon: <Loader2 className="animate-spin" size={16} />,
          };
        case 'ready':
          return {
            text: 'Ready to save',
            icon: <CheckCircle size={16} className="text-green-500" />,
          };
        case 'error':
          return {
            text: `Error: ${pendingPromoVideo.error}`,
            icon: <AlertCircle size={16} className="text-red-500" />,
          };
        default:
          return null;
      }
    }

    return null;
  };

  const renderVideoPreview = () => {
    if (promoVideoValue instanceof File) {
      // For new file uploads, show a placeholder until upload
      return (
        <div className="flex h-full w-full items-center justify-center bg-muted/50">
          <div className="text-center">
            <Video size={48} className="mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground text-sm">
              Video selected: {promoVideoValue.name}
            </p>
            <p className="text-muted-foreground text-xs">
              Upload will start when you save
            </p>
          </div>
        </div>
      );
    }

    if (
      promoVideoValue &&
      typeof promoVideoValue === 'object' &&
      'muxPlaybackId' in promoVideoValue
    ) {
      // Handle different video processing states
      const videoStatus = promoVideoValue.status || 'PENDING';

      if (videoStatus === 'READY' && promoVideoValue.muxPlaybackId) {
        // Video is ready - show VideoPlayer
        return (
          <VideoPlayer
            playbackId={promoVideoValue.muxPlaybackId}
            title="Promotional Video"
            autoPlay={false}
            muted={true}
            style={{ width: '100%', height: '100%' }}
          />
        );
      }
      // Video is processing or failed - show status
      return (
        <div className="flex h-full w-full items-center justify-center bg-muted/50">
          <div className="text-center">
            {videoStatus === 'PROCESSING' && (
              <>
                <Loader2
                  size={48}
                  className="mx-auto mb-2 animate-spin text-primary"
                />
                <p className="font-medium text-sm">Processing Video</p>
                <p className="text-muted-foreground text-xs">
                  This may take a few minutes
                </p>
              </>
            )}
            {videoStatus === 'PENDING' && (
              <>
                <Video
                  size={48}
                  className="mx-auto mb-2 text-muted-foreground"
                />
                <p className="font-medium text-sm">Video Uploaded</p>
                <p className="text-muted-foreground text-xs">
                  Processing will begin shortly
                </p>
              </>
            )}
            {videoStatus === 'FAILED' && (
              <>
                <AlertCircle
                  size={48}
                  className="mx-auto mb-2 text-destructive"
                />
                <p className="font-medium text-destructive text-sm">
                  Processing Failed
                </p>
                <p className="text-muted-foreground text-xs">
                  Please try uploading again
                </p>
              </>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <FormSection
      title="Promotional Video"
      description="Upload a short promotional video (2-5 minutes) to showcase your course"
      icon={<Film size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      <FormField
        control={form.control}
        name="courseInfo.promoVideo"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              {field.value ? (
                <div className="space-y-4">
                  <div className="relative aspect-video overflow-hidden rounded-xl bg-background/30 backdrop-blur-sm">
                    {renderVideoPreview()}
                  </div>

                  {/* Upload Status */}
                  {getUploadStatus() && (
                    <div className="flex items-center space-x-2 rounded-xl border bg-background/50 p-3">
                      {getUploadStatus()?.icon}
                      <span className="text-sm">{getUploadStatus()?.text}</span>
                    </div>
                  )}

                  {/* Processing Status for existing videos */}
                  {promoVideoValue &&
                    typeof promoVideoValue === 'object' &&
                    'status' in promoVideoValue &&
                    promoVideoValue.status &&
                    promoVideoValue.status !== 'READY' && (
                      <StatusIndicator
                        status={
                          promoVideoValue.status as
                            | 'PENDING'
                            | 'PROCESSING'
                            | 'FAILED'
                        }
                        type="video"
                      />
                    )}

                  {/* Progress Bar - only show during active upload */}
                  {pendingPromoVideo?.status === 'uploading' &&
                    pendingPromoVideo.progress && (
                      <Progress
                        value={pendingPromoVideo.progress}
                        className="w-full"
                      />
                    )}

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // If it's an existing asset, mark for deletion
                        if (
                          promoVideoValue &&
                          typeof promoVideoValue === 'object' &&
                          'id' in promoVideoValue &&
                          promoVideoValue.id
                        ) {
                          assetManager.markAssetForDeletion(promoVideoValue.id);
                        }

                        field.onChange(null);
                        assetManager.clearPendingAsset('promoVideo');
                        setValidationError('');
                      }}
                      className="rounded-xl"
                      disabled={assetManager.state.isProcessing}
                    >
                      <Trash2 size={14} className="mr-2" />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className={cn(
                    'cursor-pointer rounded-xl border-2 border-dashed p-6 text-center backdrop-blur-sm transition-all duration-200',
                    dragActive
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-background/20 hover:border-primary/50',
                    assetManager.state.isProcessing &&
                      'cursor-not-allowed opacity-50'
                  )}
                  onKeyDown={(e) => {
                    if (
                      (e.key === 'Enter' || e.key === ' ') &&
                      !assetManager.state.isProcessing
                    ) {
                      e.preventDefault();
                      const fileInput = document.createElement('input');
                      fileInput.type = 'file';
                      fileInput.accept = 'video/*';
                      fileInput.onchange = (ev) => {
                        const file = (ev.target as HTMLInputElement).files?.[0];
                        if (file) {
                          handleFileSelect(file, field);
                        }
                      };
                      fileInput.click();
                    }
                  }}
                  onDragEnter={(e) => handleDrag(e, true)}
                  onDragLeave={(e) => handleDrag(e, false)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleFileDrop(e, field)}
                  onClick={() => {
                    if (!assetManager.state.isProcessing) {
                      const fileInput = document.createElement('input');
                      fileInput.type = 'file';
                      fileInput.accept = 'video/*';
                      fileInput.onchange = (ev) => {
                        const file = (ev.target as HTMLInputElement).files?.[0];
                        if (file) {
                          handleFileSelect(file, field);
                        }
                      };
                      fileInput.click();
                    }
                  }}
                  disabled={assetManager.state.isProcessing}
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
                    <Video size={20} className="text-primary" />
                  </div>
                  <h3 className="mb-1 font-medium text-foreground">
                    {dragActive
                      ? 'Drop video here'
                      : 'Upload Promotional Video'}
                  </h3>
                  <p className="mb-1 text-muted-foreground text-sm">
                    MP4, WebM or MOV • 2-5 minutes • Max 1GB
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Drag and drop or click to browse
                  </p>
                </button>
              )}
            </FormControl>
            <FormMessage />

            {/* Validation Error */}
            {validationError && (
              <div className="mt-2 flex items-center space-x-2 rounded-xl border-2 border-destructive/20 bg-destructive/10 p-3 backdrop-blur-sm">
                <AlertCircle size={14} className="text-destructive" />
                <p className="text-destructive text-sm">{validationError}</p>
              </div>
            )}
          </FormItem>
        )}
      />

      {/* Pro Tip */}
      <div className="rounded-xl border-2 bg-accent/10 p-3 backdrop-blur-sm">
        <div className="flex items-start space-x-2">
          <Lightbulb
            size={14}
            className="mt-0.5 flex-shrink-0 text-yellow-500"
          />
          <div>
            <h4 className="mb-1 font-medium text-sm text-yellow-600">
              Pro Tip
            </h4>
            <p className="text-muted-foreground text-xs leading-relaxed">
              A compelling promotional video significantly increases enrollment
              rates. Include course highlights, your teaching approach, and the
              key benefits students will gain. Upload will happen when you save
              the course.
            </p>
          </div>
        </div>
      </div>
    </FormSection>
  );
};

export default PromotionalVideoUpload;
