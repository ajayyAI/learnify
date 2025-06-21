'use client';

import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  File as FileIcon,
  Play,
  Trash2,
  UploadCloud,
  Video,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useFieldArray } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

// Helper to format file size
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const ContentUploadStep: React.FC = () => {
  const { form } = useCourseForm();

  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>(
    {}
  );

  const {
    fields: resourceFields,
    append: appendResource,
    remove: removeResource,
  } = useFieldArray({
    control: form.control,
    name: 'content.resources',
  });

  const curriculum = form.watch('curriculum');
  const videoLessons = curriculum.chapters.flatMap((chapter) =>
    chapter.lessons.filter((lesson) => lesson.contentType === 'VIDEO')
  );

  const handleFileDrop = (
    e: React.DragEvent<HTMLDivElement>,
    field: any,
    multiple = false
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (multiple) {
        field.onChange([
          ...(field.value || []),
          ...Array.from(e.dataTransfer.files),
        ]);
      } else {
        field.onChange(e.dataTransfer.files[0]);
      }
    }
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>, active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(active);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <FormSection
            title="Course Promo Video"
            description="Upload an engaging preview video for your course (optional)."
            icon={<Video size={20} />}
          >
            <FormField
              control={form.control}
              name="content.promoVideo"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <div
                      className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                        dragActive
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      onDragOver={(e) => handleDrag(e, true)}
                      onDragLeave={(e) => handleDrag(e, false)}
                      onDrop={(e) => handleFileDrop(e, field)}
                    >
                      <UploadCloud className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                      <p className="font-semibold">Drag & drop video here</p>
                      <p className="text-muted-foreground text-sm">or</p>
                      <Input
                        type="file"
                        id="promo-video-upload"
                        className="hidden"
                        accept="video/*"
                        onChange={(e) =>
                          field.onChange(
                            e.target.files ? e.target.files[0] : null
                          )
                        }
                      />
                      <label
                        htmlFor="promo-video-upload"
                        className="mt-2 inline-block cursor-pointer text-primary underline"
                      >
                        Browse files
                      </label>
                      <p className="mt-2 text-muted-foreground text-xs">
                        Max 1GB. Recommended: 1080p, 16:9
                      </p>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.watch('content.promoVideo') && (
              <div className="mt-4 space-y-2">
                <p className="font-medium text-sm">Uploaded Video:</p>
                <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                  <div className="flex items-center space-x-3">
                    <Play size={16} className="text-muted-foreground" />
                    <span className="text-sm">
                      {form.watch('content.promoVideo').name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      ({formatFileSize(form.watch('content.promoVideo').size)})
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      form.setValue('content.promoVideo', undefined)
                    }
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            )}
          </FormSection>

          <FormSection
            title="Downloadable Resources"
            description="Provide files for your students to download (e.g., PDFs, code)."
            icon={<FileIcon size={20} />}
          >
            <FormField
              control={form.control}
              name="content.resources"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <div className="rounded-lg border-2 border-border border-dashed p-4 text-center">
                      <UploadCloud className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                      <p className="font-semibold text-sm">
                        Drag & drop files here
                      </p>
                      <Input
                        type="file"
                        id="resources-upload"
                        className="hidden"
                        multiple
                        onChange={(e) =>
                          field.onChange([
                            ...(field.value || []),
                            ...Array.from(e.target.files || []),
                          ])
                        }
                      />
                      <label
                        htmlFor="resources-upload"
                        className="mt-1 inline-block cursor-pointer text-primary text-sm underline"
                      >
                        Browse files
                      </label>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="mt-4 space-y-2">
              {resourceFields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex items-center justify-between rounded-lg bg-muted p-3"
                >
                  <div className="flex items-center space-x-3">
                    <FileIcon size={16} className="text-muted-foreground" />
                    <span className="text-sm">{field.name}</span>
                    <span className="text-muted-foreground text-xs">
                      ({formatFileSize(field.size)})
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeResource(index)}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          </FormSection>

          <FormSection
            title="Lesson Content"
            description="Upload video content for each lesson in your curriculum."
          >
            <div className="space-y-6">
              {videoLessons.map((lesson) => (
                <div key={lesson.id}>
                  <h4 className="mb-2 font-medium text-md">{lesson.title}</h4>
                  <FormField
                    control={form.control}
                    name={`content.lessonContents.${lesson.id}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="file"
                            accept="video/*"
                            onChange={(e) =>
                              field.onChange(
                                e.target.files ? e.target.files[0] : null
                              )
                            }
                          />
                        </FormControl>
                        {field.value && (
                          <div className="mt-2 flex items-center justify-between rounded-lg bg-muted p-2">
                            <div className="flex items-center space-x-2">
                              <Play size={14} />
                              <span className="text-sm">
                                {field.value.name}
                              </span>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => field.onChange(null)}
                            >
                              <Trash2 size={14} className="text-destructive" />
                            </Button>
                          </div>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              ))}
              {videoLessons.length === 0 && (
                <p className="py-4 text-center text-muted-foreground text-sm">
                  No video lessons in your curriculum yet. Add some in the
                  'Curriculum' step.
                </p>
              )}
            </div>
          </FormSection>
        </div>
        <div className="lg:col-span-1">{/* Preview or info can go here */}</div>
      </div>
    </div>
  );
};

export default ContentUploadStep;
