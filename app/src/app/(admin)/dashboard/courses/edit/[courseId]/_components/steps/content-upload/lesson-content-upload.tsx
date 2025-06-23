'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  File as FileIcon,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import React from 'react';
import { type Control, useFieldArray } from 'react-hook-form';
import type { Chapter, ContentUpload, Lesson } from '../../schema';
import FormSection from '../../shared/form-section';

interface LessonContentUploadProps {
  control: Control<{ content: ContentUpload }>;
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  uploadProgress: Record<string, number>;
  dragActive: boolean;
  onClearSelection: () => void;
  onDrag: (e: React.DragEvent<HTMLDivElement>, active: boolean) => void;
  onFileDrop: (
    e: React.DragEvent<HTMLDivElement>,
    field: { value: File | null; onChange: (value: File | null) => void },
    multiple?: boolean
  ) => void;
}

// Helper to format file size
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

// Helper to get file type icon
const getFileIcon = (fileType: string) => {
  if (fileType.includes('video')) return Video;
  if (fileType.includes('image')) return FileIcon;
  return FileIcon;
};

export const LessonContentUpload: React.FC<LessonContentUploadProps> = ({
  control,
  selectedChapter,
  selectedLesson,
  uploadProgress,
  dragActive,
  onClearSelection,
  onDrag,
  onFileDrop,
}) => {
  const lessonId = selectedLesson?.id || 'default';

  // Per-lesson resources field array
  const {
    fields: resourceFields,
    append: appendResource,
    remove: removeResource,
  } = useFieldArray({
    control,
    name: `content.lessonResources.${lessonId}`,
  });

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
                  Upload video files for your video lessons. Supports MP4, MOV,
                  and other formats.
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

        <FormField
          control={control}
          name={`content.lessonContents.${lessonId}`}
          render={({ field }) => (
            <FormItem>
              <FormControl>
                {selectedLesson.contentType === 'DOCUMENT' ? (
                  // Rich Text Editor for document/article content
                  <div className="overflow-hidden rounded-xl border-2 bg-background/30 backdrop-blur-sm">
                    <div className="border-b bg-background/50 p-4">
                      <h4 className="mb-1 font-medium text-foreground">
                        Article Content
                      </h4>
                      <p className="text-muted-foreground text-sm">
                        Write your lesson content directly using the rich text
                        editor below.
                      </p>
                    </div>
                    <div className="p-4">
                      <RichTextEditor
                        value={field.value || ''}
                        onChange={field.onChange}
                        mode="full"
                        placeholder="Start writing your lesson content..."
                      />
                    </div>
                  </div>
                ) : field.value ? (
                  // File uploaded state
                  <div className="rounded-xl border-2 bg-background/30 p-6 text-center backdrop-blur-sm">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
                      {React.createElement(
                        getFileIcon(field.value.type || ''),
                        {
                          size: 24,
                          className: 'text-primary',
                        }
                      )}
                    </div>
                    <h3 className="mb-1 font-medium text-foreground text-lg">
                      {field.value.name}
                    </h3>
                    <p className="mb-6 text-muted-foreground">
                      {formatFileSize(field.value.size)} • Uploaded
                    </p>

                    <div className="flex justify-center space-x-4">
                      <Button type="button" className="rounded-xl">
                        <Play size={16} className="mr-2" />
                        Preview
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => field.onChange(null)}
                      >
                        <RefreshCw size={16} className="mr-2" />
                        Replace
                      </Button>
                    </div>
                  </div>
                ) : (
                  // Drag & drop zone for video files
                  <div
                    className={cn(
                      'cursor-pointer rounded-xl border-2 border-dashed bg-background/20 p-12 text-center backdrop-blur-sm transition-colors',
                      dragActive && 'border-primary bg-primary/5 text-primary',
                      'hover:border-primary/50 hover:bg-primary/5'
                    )}
                    onDragEnter={(e) => onDrag(e, true)}
                    onDragLeave={(e) => onDrag(e, false)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => onFileDrop(e, field)}
                    onClick={() => {
                      const fileInput = document.createElement('input');
                      fileInput.type = 'file';
                      fileInput.accept = 'video/*';
                      fileInput.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) {
                          field.onChange(file);
                        }
                      };
                      fileInput.click();
                    }}
                  >
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
                      <UploadCloud size={24} className="text-primary" />
                    </div>
                    <h3 className="mb-2 font-medium text-foreground text-lg">
                      {dragActive ? 'Drop video here' : 'Upload Video'}
                    </h3>
                    <p className="mb-4 text-muted-foreground">
                      Drag and drop your video file or click to browse
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Supported formats: MP4, MOV, AVI, WMV • Max 500MB
                    </p>
                  </div>
                )}
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormSection>

      {/* Optional Resources Section */}
      <details className="rounded-xl border-2 bg-card/30 backdrop-blur-sm">
        <summary className="cursor-pointer p-4 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground">
          <span className="inline-flex items-center gap-2">
            Add Lesson Resources (Optional)
          </span>
          <span className="ml-2 text-xs opacity-60">Click to expand</span>
        </summary>

        <div className="border-border/50 border-t px-4 pb-4">
          <p className="mb-4 text-muted-foreground text-sm">
            Add supplementary materials like worksheets, PDFs, reference files,
            or external links for this lesson.
          </p>

          <div className="space-y-3">
            {resourceFields.map((field, index) => (
              <div
                key={field.id}
                className="space-y-3 rounded-xl border bg-background/50 p-4"
              >
                {/* Resource Type Selection */}
                <FormField
                  control={control}
                  name={`content.lessonResources.${lessonId}.${index}.type`}
                  render={({ field: typeField }) => (
                    <FormItem>
                      <FormControl>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant={
                              typeField.value === 'INTERNAL'
                                ? 'default'
                                : 'outline'
                            }
                            size="sm"
                            onClick={() => typeField.onChange('INTERNAL')}
                            className="flex-1"
                          >
                            <UploadCloud size={14} className="mr-1" />
                            File Upload
                          </Button>
                          <Button
                            type="button"
                            variant={
                              typeField.value === 'EXTERNAL'
                                ? 'default'
                                : 'outline'
                            }
                            size="sm"
                            onClick={() => typeField.onChange('EXTERNAL')}
                            className="flex-1"
                          >
                            <FileIcon size={14} className="mr-1" />
                            External Link
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Resource Title */}
                <FormField
                  control={control}
                  name={`content.lessonResources.${lessonId}.${index}.title`}
                  render={({ field: titleField }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          placeholder="Resource title (e.g., 'Additional Reading', 'Practice Worksheet')"
                          {...titleField}
                          className="border-0 bg-transparent px-0 font-medium"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Resource Content - File or URL based on type */}
                <FormField
                  control={control}
                  name={`content.lessonResources.${lessonId}.${index}.type`}
                  render={({ field: typeField }) => (
                    <>
                      {typeField.value === 'INTERNAL' ? (
                        <FormField
                          control={control}
                          name={`content.lessonResources.${lessonId}.${index}.file`}
                          render={({ field: fileField }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="file"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      fileField.onChange(file);
                                    }
                                  }}
                                  className="rounded-xl border border-border"
                                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.rar"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ) : (
                        <FormField
                          control={control}
                          name={`content.lessonResources.${lessonId}.${index}.url`}
                          render={({ field: urlField }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="url"
                                  placeholder="https://example.com/resource"
                                  {...urlField}
                                  className="rounded-xl border border-border"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </>
                  )}
                />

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
              onClick={() =>
                appendResource({
                  type: 'INTERNAL',
                  title: '',
                  file: null,
                  url: '',
                })
              }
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
