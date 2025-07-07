'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { MuxVideoUploader } from '@/components/global/video-upload/mux-video-uploader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import { AssetStatus, ContentType } from '@/types';
import { File as FileIcon, Plus, Video, X } from 'lucide-react';
import React, { useState } from 'react';
import FormSection from '../../shared/form-section';
import { ResourceItem } from './resource-item';

interface LessonContentUploadProps {
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  onClearSelection: () => void;
  onLessonContentUpdate: (
    lessonId: string,
    content: Lesson['content'] | undefined
  ) => void;
  onLessonResourcesUpdate: (
    lessonId: string,
    resources: LessonResource[]
  ) => void;
  onVideoUploadComplete?: (lessonId: string, assetId: string) => void;
}

export const LessonContentUpload: React.FC<LessonContentUploadProps> = ({
  selectedLesson,
  onClearSelection,
  onLessonContentUpdate,
  onLessonResourcesUpdate,
  onVideoUploadComplete,
}) => {
  const [resources, setResources] = useState<LessonResource[]>(
    selectedLesson?.resources || []
  );

  // Update resources when lesson changes
  React.useEffect(() => {
    if (selectedLesson) {
      setResources(selectedLesson.resources || []);
    }
  }, [selectedLesson]);

  const handleContentUpdate = (content: Lesson['content'] | undefined) => {
    if (selectedLesson?.id) {
      onLessonContentUpdate(selectedLesson.id, content);
    }
  };

  const handleResourcesUpdate = (updatedResources: LessonResource[]) => {
    setResources(updatedResources);
    if (selectedLesson?.id) {
      onLessonResourcesUpdate(selectedLesson.id, updatedResources);
    }
  };

  const addResource = () => {
    const newResource: LessonResource = {
      type: 'EXTERNAL',
      title: '',
      externalUrl: '',
    };
    handleResourcesUpdate([...resources, newResource]);
  };

  const updateResource = (
    index: number,
    updatedResource: Partial<LessonResource>
  ) => {
    const updatedResources = resources.map((resource, i) =>
      i === index ? { ...resource, ...updatedResource } : resource
    );
    handleResourcesUpdate(updatedResources);
  };

  const removeResource = (index: number) => {
    const updatedResources = resources.filter((_, i) => i !== index);
    handleResourcesUpdate(updatedResources);
  };

  // Handle successful video upload
  const handleVideoUploadSuccess = (data: {
    assetId: string;
    uploadId?: string;
    fileName: string;
    fileSize: number;
  }) => {
    if (!selectedLesson?.id) return;

    // Update the lesson content with video asset information
    handleContentUpdate({
      contentType: ContentType.VIDEO,
      mediaAssetId: data.assetId,
      processingStatus: AssetStatus.PROCESSING, // will be updated to READY by webhook later
      // Duration and other metadata will be set by webhooks
    });

    // Notify parent component
    if (selectedLesson.id) {
      onVideoUploadComplete?.(selectedLesson.id, data.assetId);
    }
  };

  const handleVideoUploadError = (_error: Error) => {
    // Error handling is now managed by Mux uploader natively
  };

  const handleVideoUploadProgress = (_progress: { percentage: number }) => {
    // Progress tracking is now handled by Mux uploader natively
  };

  const handleVideoRemoved = () => {
    // Clear lesson content for this lesson
    handleContentUpdate(undefined);
  };

  if (!selectedLesson) {
    return (
      <FormSection
        title="Upload Course Content"
        description="Select a lesson from the course structure to upload its content"
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
            <div className="flex items-start space-x-3">
              <div className="mt-1">
                <Video size={20} className="text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Video Lessons</h3>
                <p className="mt-1 text-muted-foreground text-sm">
                  Upload videos directly to Mux with progress tracking and
                  automatic processing.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
            <div className="flex items-start space-x-3">
              <div className="mt-1">
                <FileIcon size={20} className="text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Article Lessons</h3>
                <p className="mt-1 text-muted-foreground text-sm">
                  Write article content directly using the rich text editor.
                  Perfect for text-based lessons.
                </p>
              </div>
            </div>
          </div>
        </div>
      </FormSection>
    );
  }

  // Check if this lesson has an existing video
  const existingVideo =
    selectedLesson.content?.contentType === 'VIDEO' &&
    selectedLesson.content.mediaAssetId
      ? {
          assetId: selectedLesson.content.mediaAssetId,
          fileName: selectedLesson.title || 'Video content',
          muxPlaybackId: selectedLesson.content.muxPlaybackId,
        }
      : undefined;

  return (
    <div className="space-y-6">
      {/* Lesson Content Upload */}
      <FormSection
        title={selectedLesson.title}
        description={selectedLesson.description}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Badge className="rounded-full bg-primary/10 px-3 py-1 text-primary backdrop-blur-sm">
              {selectedLesson.contentType === 'VIDEO' ? (
                <Video size={12} className="mr-1" />
              ) : (
                <FileIcon size={12} className="mr-1" />
              )}
              {selectedLesson.contentType}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            className="h-auto p-2"
          >
            <X size={16} />
          </Button>
        </div>

        {/* Video Upload Section */}
        {selectedLesson.contentType === 'VIDEO' && (
          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Video Content</h4>
            <MuxVideoUploader
              lessonId={selectedLesson.id || ''}
              onUploadSuccess={handleVideoUploadSuccess}
              onUploadError={handleVideoUploadError}
              onUploadProgress={handleVideoUploadProgress}
              onRemoveExisting={handleVideoRemoved}
              existingVideo={existingVideo}
              className="w-full"
            />
          </div>
        )}

        {/* Document Content Section */}
        {selectedLesson.contentType === 'DOCUMENT' && (
          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Document Content</h4>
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
        )}
      </FormSection>

      {/* Lesson Resources */}
      <FormSection
        title="Additional Resources"
        description="Add supplementary materials for this lesson"
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-4">
          {resources.map((resource, index) => (
            <ResourceItem
              key={index}
              lessonId={selectedLesson?.id || ''}
              resource={resource}
              onChange={(updated) => updateResource(index, updated)}
              onRemove={() => removeResource(index)}
            />
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={addResource}
            className="w-full rounded-xl"
          >
            <Plus size={16} className="mr-2" />
            Add Resource
          </Button>
        </div>
      </FormSection>
    </div>
  );
};
