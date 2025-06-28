'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import { ContentType } from '@/types';
import { File as FileIcon, Plus, Trash2, Unlock, Video, X } from 'lucide-react';
import React, { useState } from 'react';
import FormSection from '../../shared/form-section';

interface LessonContentUploadProps {
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  uploadProgress: Record<string, number>;
  onClearSelection: () => void;
  onLessonContentUpdate: (lessonId: string, content: Lesson['content']) => void;
  onLessonResourcesUpdate: (
    lessonId: string,
    resources: LessonResource[]
  ) => void;
}

export const LessonContentUpload: React.FC<LessonContentUploadProps> = ({
  selectedChapter,
  selectedLesson,
  uploadProgress,
  onClearSelection,
  onLessonContentUpdate,
  onLessonResourcesUpdate,
}) => {
  const [resources, setResources] = useState<LessonResource[]>(
    selectedLesson?.resources || []
  );

  // Update resources when lesson changes
  React.useEffect(() => {
    if (selectedLesson) {
      setResources(selectedLesson.resources || []);
    }
  }, [selectedLesson?.id]);

  const handleContentUpdate = (content: Lesson['content']) => {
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
                  Manage video metadata and settings. Video uploads are handled
                  separately.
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
              {selectedLesson.contentType === 'VIDEO' ? 'Video' : 'Article'}
            </Badge>
            {selectedLesson.isFreePreview && (
              <Badge className="rounded-full bg-accent/10 px-3 py-1 text-accent backdrop-blur-sm">
                <Unlock size={12} className="mr-1" />
                Free Preview
              </Badge>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClearSelection}
            className="rounded-xl text-muted-foreground hover:text-foreground"
          >
            <X size={20} />
          </Button>
        </div>

        {selectedLesson.contentType === 'DOCUMENT' ? (
          // Rich Text Editor for document content
          <div className="overflow-hidden rounded-xl border-2 bg-background/30 backdrop-blur-sm">
            <div className="border-b bg-background/50 p-4">
              <h4 className="mb-1 font-medium text-foreground">
                Article Content
              </h4>
              <p className="text-muted-foreground text-sm">
                Write your lesson content using the rich text editor below.
              </p>
            </div>
            <div className="p-4">
              <RichTextEditor
                value={
                  selectedLesson.content?.contentType === 'DOCUMENT'
                    ? selectedLesson.content.body || ''
                    : ''
                }
                onChange={(body) =>
                  handleContentUpdate({
                    contentType: ContentType.DOCUMENT,
                    format: 'html',
                    body,
                    wordCount: body.replace(/<[^>]*>/g, '').split(/\s+/).length,
                    estimatedReadTime: Math.ceil(
                      body.replace(/<[^>]*>/g, '').split(/\s+/).length / 200
                    ),
                  })
                }
                mode="full"
                placeholder="Start writing your lesson content..."
              />
            </div>
          </div>
        ) : (
          // Video lesson metadata
          <div className="rounded-xl border-2 bg-background/30 p-6 text-center backdrop-blur-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
              <Video size={24} className="text-primary" />
            </div>
            <h3 className="mb-2 font-medium text-foreground text-lg">
              Video Lesson
            </h3>
            <p className="mb-6 text-muted-foreground">
              Video content and metadata will be managed through the asset
              upload system. Configure lesson settings and add resources below.
            </p>

            {selectedLesson.content?.contentType === 'VIDEO' &&
              selectedLesson.content.mediaAssetId && (
                <div className="mt-4 rounded-lg bg-background/50 p-3">
                  <p className="text-foreground text-sm">
                    <strong>Media Asset:</strong>{' '}
                    {selectedLesson.content.mediaAssetId}
                  </p>
                  {selectedLesson.content.duration && (
                    <p className="text-muted-foreground text-sm">
                      Duration:{' '}
                      {Math.floor(selectedLesson.content.duration / 60)}:
                      {selectedLesson.content.duration % 60}
                    </p>
                  )}
                </div>
              )}
          </div>
        )}
      </FormSection>

      {/* Lesson Resources Section */}
      <details className="rounded-xl border-2 bg-card/30 backdrop-blur-sm">
        <summary className="cursor-pointer p-4 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground">
          <span className="inline-flex items-center gap-2">
            Lesson Resources ({resources.length})
          </span>
          <span className="ml-2 text-xs opacity-60">Click to manage</span>
        </summary>

        <div className="border-border/50 border-t px-4 pb-4">
          <p className="mb-4 text-muted-foreground text-sm">
            Add supplementary materials like PDFs, worksheets, or external links
            for this lesson.
          </p>

          <div className="space-y-3">
            {resources.map((resource, index) => (
              <div
                key={index}
                className="space-y-3 rounded-xl border bg-background/50 p-4"
              >
                {/* Resource Type Selection */}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={
                      resource.type === 'INTERNAL' ? 'default' : 'outline'
                    }
                    size="sm"
                    onClick={() => updateResource(index, { type: 'INTERNAL' })}
                    className="flex-1"
                  >
                    <FileIcon size={14} className="mr-1" />
                    File Upload
                  </Button>
                  <Button
                    type="button"
                    variant={
                      resource.type === 'EXTERNAL' ? 'default' : 'outline'
                    }
                    size="sm"
                    onClick={() => updateResource(index, { type: 'EXTERNAL' })}
                    className="flex-1"
                  >
                    <FileIcon size={14} className="mr-1" />
                    External Link
                  </Button>
                </div>

                {/* Resource Title */}
                <Input
                  placeholder="Resource title (e.g., 'Additional Reading', 'Practice Worksheet')"
                  value={resource.title}
                  onChange={(e) =>
                    updateResource(index, { title: e.target.value })
                  }
                  className="border-0 bg-transparent px-0 font-medium"
                />

                {/* Resource Content */}
                {resource.type === 'INTERNAL' ? (
                  <div className="rounded-lg border-2 border-dashed bg-background/30 p-4 text-center">
                    <p className="text-muted-foreground text-sm">
                      File uploads will be handled through the asset management
                      system. Asset ID will be stored here when uploaded.
                    </p>
                    {resource.assetId && (
                      <p className="mt-2 text-foreground text-sm">
                        <strong>Asset ID:</strong> {resource.assetId}
                      </p>
                    )}
                  </div>
                ) : (
                  <Input
                    type="url"
                    placeholder="https://example.com/resource"
                    value={resource.externalUrl || ''}
                    onChange={(e) =>
                      updateResource(index, { externalUrl: e.target.value })
                    }
                    className="rounded-xl border border-border"
                  />
                )}

                {/* Remove Resource Button */}
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeResource(index)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 size={14} className="mr-1" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              onClick={addResource}
              className="w-full rounded-xl border-dashed"
            >
              <Plus size={16} className="mr-2" />
              Add Resource
            </Button>
          </div>
        </div>
      </details>
    </div>
  );
};
