'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
} from '@/components/ui/file-upload';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/sonner';
import { useDeleteAsset } from '@/hooks/assets';
import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import { ContentType } from '@/types';
import { File as FileIcon, Plus, Trash2, Upload, Video } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import FormSection from '../../shared/form-section';
import { ResourceItem } from './resource-item';
import { UploadStatusCard } from './upload-status-card';

interface LessonUploadState {
  status:
    | 'idle'
    | 'preparing'
    | 'uploading'
    | 'processing'
    | 'success'
    | 'error';
  progress: number;
  assetId?: string;
  error?: string;
  fileName?: string;
}

interface UploadManager {
  lessonUploads: Map<string, LessonUploadState>;
  startUpload: (lessonId: string, file: File) => Promise<void>;
  cancelUpload: (lessonId: string) => void;
  getUploadState: (lessonId: string) => LessonUploadState;
  clearUpload: (lessonId: string) => void;
}

interface LessonContentUploadProps {
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  uploadManager: UploadManager;
  onClearSelection: () => void;
  onLessonContentUpdate: (
    lessonId: string,
    content: Lesson['content'] | undefined
  ) => void;
  onLessonResourcesUpdate: (
    lessonId: string,
    resources: LessonResource[]
  ) => void;
}

export const LessonContentUpload: React.FC<LessonContentUploadProps> = ({
  selectedLesson,
  uploadManager,
  onClearSelection: _onClearSelection,
  onLessonContentUpdate,
  onLessonResourcesUpdate,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
}) => {
  const [resources, setResources] = useState<LessonResource[]>([]);

  const deleteAssetMutation = useDeleteAsset();

  // Update resources when lesson changes
  useEffect(() => {
    if (selectedLesson) {
      setResources(selectedLesson.resources || []);
    }
  }, [selectedLesson]);

  const handleContentUpdate = useCallback(
    (content: Lesson['content'] | undefined) => {
      if (selectedLesson?.id) {
        onLessonContentUpdate(selectedLesson.id, content);
      }
    },
    [selectedLesson?.id, onLessonContentUpdate]
  );

  const handleResourcesUpdate = useCallback(
    (updatedResources: LessonResource[]) => {
      setResources(updatedResources);
      if (selectedLesson?.id) {
        onLessonResourcesUpdate(selectedLesson.id, updatedResources);
      }
    },
    [selectedLesson?.id, onLessonResourcesUpdate]
  );

  const addResource = useCallback(() => {
    const newResource: LessonResource = {
      type: 'EXTERNAL',
      title: '',
      externalUrl: '',
    };
    handleResourcesUpdate([...resources, newResource]);
  }, [resources, handleResourcesUpdate]);

  const updateResource = useCallback(
    (index: number, updatedResource: Partial<LessonResource>) => {
      const updatedResources = resources.map((resource, i) =>
        i === index ? { ...resource, ...updatedResource } : resource
      );
      handleResourcesUpdate(updatedResources);
    },
    [resources, handleResourcesUpdate]
  );

  const removeResource = useCallback(
    (index: number) => {
      const updatedResources = resources.filter((_, i) => i !== index);
      handleResourcesUpdate(updatedResources);
    },
    [resources, handleResourcesUpdate]
  );

  const handleRemoveVideo = useCallback(async () => {
    const videoContent = selectedLesson?.content;
    if (
      !videoContent ||
      videoContent.contentType !== 'VIDEO' ||
      !videoContent.mediaAssetId
    )
      return;

    try {
      await deleteAssetMutation.mutateAsync(videoContent.mediaAssetId);
      handleContentUpdate(undefined);
      toast.success('Video removed');
    } catch (_error) {
      toast.error('Failed to remove video');
    }
  }, [selectedLesson?.content, deleteAssetMutation, handleContentUpdate]);

  const handleVideoUpload = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async (files: File[]) => {
      if (!files.length || !selectedLesson?.id) return;

      const file = files[0];
      const lessonId = selectedLesson.id;

      // Validate file
      if (!file.type.startsWith('video/')) {
        toast.error('Please select a video file');
        return;
      }

      if (file.size > 5 * 1024 * 1024 * 1024) {
        toast.error('Video file must be less than 5GB');
        return;
      }

      // Check current upload state before starting
      const currentState = uploadManager.getUploadState(lessonId);
      if (
        currentState.status === 'uploading' ||
        currentState.status === 'preparing'
      ) {
        toast.error('Upload already in progress for this lesson');
        return;
      }

      try {
        await uploadManager.startUpload(lessonId, file);
        toast.success('Upload started');
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';

        // Handle specific error cases
        if (errorMessage.includes('timeout')) {
          toast.error('Upload request timed out. Please try again.');
        } else if (
          errorMessage.includes('rate limit') ||
          errorMessage.includes('429')
        ) {
          toast.error('Too many uploads. Please wait a moment and try again.');
        } else {
          toast.error('Failed to start upload');
        }
      }
    },
    [selectedLesson?.id, uploadManager]
  );

  const handleCancelUpload = useCallback(() => {
    if (selectedLesson?.id) {
      uploadManager.cancelUpload(selectedLesson.id);
      toast.info('Upload cancelled');
    }
  }, [selectedLesson?.id, uploadManager]);

  const handleRetryUpload = useCallback(() => {
    if (!selectedLesson?.id) return;

    // Clear the error state first
    uploadManager.clearUpload(selectedLesson.id);

    // Create a file input to re-select the file
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.onchange = (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        handleVideoUpload(Array.from(files));
      }
    };
    input.click();
  }, [selectedLesson?.id, uploadManager, handleVideoUpload]);

  if (!selectedLesson) {
    return (
      <FormSection
        title="Upload Course Content"
        description="Select a lesson from the course structure to upload its content"
        className="rounded-xl border-2"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center space-x-3">
                <div className="rounded-lg bg-muted p-2">
                  <Video size={24} className="text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="text-lg">Video Lessons</CardTitle>
                  <CardDescription>
                    Upload videos with automatic processing
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center space-x-3">
                <div className="rounded-lg bg-muted p-2">
                  <FileIcon size={24} className="text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="text-lg">Article Lessons</CardTitle>
                  <CardDescription>
                    Create rich text content with formatting
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>
      </FormSection>
    );
  }

  // Get upload state for current lesson
  const uploadState = uploadManager.getUploadState(selectedLesson.id || '');
  const videoContent =
    selectedLesson?.content?.contentType === 'VIDEO'
      ? selectedLesson.content
      : null;
  const hasExistingVideo = Boolean(videoContent?.mediaAssetId);
  const isVideoReady = videoContent?.processingStatus === 'READY';
  const isActivelyUploading =
    uploadState.status === 'uploading' || uploadState.status === 'preparing';
  const isProcessing =
    uploadState.status === 'processing' ||
    videoContent?.processingStatus === 'PROCESSING';

  // Show upload interface only when no existing video and not currently uploading
  const showUploadInterface =
    !hasExistingVideo &&
    !isActivelyUploading &&
    !isProcessing &&
    uploadState.status === 'idle';

  return (
    <div className="space-y-6">
      {/* Lesson Content Upload */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-3">
                <Badge
                  variant="outline"
                  className="flex items-center space-x-1"
                >
                  {selectedLesson.contentType === 'VIDEO' ? (
                    <Video size={14} />
                  ) : (
                    <FileIcon size={14} />
                  )}
                  <span>{selectedLesson.contentType}</span>
                </Badge>
                <span>{selectedLesson.title}</span>
              </CardTitle>
              {selectedLesson.description && (
                <CardDescription className="mt-2">
                  {selectedLesson.description}
                </CardDescription>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Video Upload Section */}
          {selectedLesson.contentType === 'VIDEO' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-lg">Video Content</h4>
                {isVideoReady && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleRemoveVideo}
                    disabled={deleteAssetMutation.isPending}
                  >
                    <Trash2 size={16} className="mr-2" />
                    Remove Video
                  </Button>
                )}
              </div>

              {/* Upload Interface */}
              {showUploadInterface && (
                <FileUpload
                  value={[]}
                  onValueChange={handleVideoUpload}
                  accept="video/*"
                  maxFiles={1}
                  maxSize={5 * 1024 * 1024 * 1024}
                >
                  <FileUploadDropzone className="border-2 border-muted-foreground/25 border-dashed p-8 transition-colors hover:border-primary/50 hover:bg-muted/25">
                    <div className="flex flex-col items-center justify-center space-y-4 text-center">
                      <div className="rounded-full bg-muted p-4">
                        <Upload size={32} className="text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">Upload Video</h3>
                        <p className="text-muted-foreground text-sm">
                          Drop your video file here or click to browse
                        </p>
                        <p className="mt-1 text-muted-foreground text-xs">
                          Supports MP4, MOV, AVI • Max 5GB
                        </p>
                      </div>
                      <FileUploadTrigger asChild>
                        <Button type="button" variant="secondary">
                          Select Video
                        </Button>
                      </FileUploadTrigger>
                    </div>
                  </FileUploadDropzone>
                </FileUpload>
              )}

              {/* Upload/Processing Status */}
              {(isActivelyUploading || isProcessing || hasExistingVideo) && (
                <UploadStatusCard
                  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
                  status={(() => {
                    if (uploadState.status === 'preparing') return 'preparing';
                    if (uploadState.status === 'uploading') return 'uploading';
                    if (
                      uploadState.status === 'processing' ||
                      videoContent?.processingStatus === 'PROCESSING'
                    )
                      return 'processing';
                    if (uploadState.status === 'error') return 'failed';
                    if (videoContent?.processingStatus === 'FAILED')
                      return 'failed';
                    if (videoContent?.processingStatus === 'READY') {
                      return videoContent?.videoPlaybackData
                        ? 'ready-preview'
                        : 'ready-no-preview';
                    }
                    return 'idle';
                  })()}
                  lessonTitle={selectedLesson.title}
                  progress={uploadState.progress}
                  error={uploadState.error}
                  playbackId={videoContent?.videoPlaybackData?.playbackId}
                  playbackToken={
                    videoContent?.videoPlaybackData?.tokens?.playback?.token
                  }
                  thumbnailToken={
                    videoContent?.videoPlaybackData?.tokens?.thumbnail?.token
                  }
                  onCancel={
                    isActivelyUploading ? handleCancelUpload : undefined
                  }
                  onRetry={
                    uploadState.status === 'error'
                      ? handleRetryUpload
                      : undefined
                  }
                />
              )}
            </div>
          )}

          {/* Document Content Section */}
          {selectedLesson.contentType === 'DOCUMENT' && (
            <div className="space-y-4">
              <h4 className="font-semibold text-lg">Article Content</h4>
              <div className="rounded-lg border p-4">
                <RichTextEditor
                  value={
                    selectedLesson.content?.contentType === 'DOCUMENT'
                      ? selectedLesson.content.body || ''
                      : ''
                  }
                  onChange={(content) => {
                    const updated = {
                      contentType: ContentType.DOCUMENT,
                      body: content,
                      format: 'html',
                    } as const;
                    handleContentUpdate(updated);
                  }}
                  placeholder="Write your lesson content here..."
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lesson Resources */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Resources</CardTitle>
          <CardDescription>
            Add supplementary materials and links for this lesson
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {resources.map((resource, index) => (
            <ResourceItem
              key={index}
              lessonId={selectedLesson?.id || ''}
              resource={resource}
              onChange={(updated) => updateResource(index, updated)}
              onRemove={() => removeResource(index)}
            />
          ))}

          {resources.length > 0 && <Separator />}

          <Button
            type="button"
            variant="outline"
            onClick={addResource}
            className="h-12 w-full border-2 border-dashed hover:border-primary hover:bg-muted/25"
          >
            <Plus size={16} className="mr-2" />
            Add Resource
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
