'use client';

import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AlertCircle,
  Image as ImageIcon,
  Lightbulb,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const CourseThumbnailUpload: React.FC = () => {
  const { form } = useCourseForm();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  // Watch the thumbnail value so we can react at the top-level
  const thumbnailValue = useWatch({
    control: form.control,
    name: 'courseInfo.thumbnail',
  });

  // Update preview whenever the form value changes
  useEffect(() => {
    try {
      if (thumbnailValue && typeof thumbnailValue !== 'string') {
        if (thumbnailValue instanceof File) {
          const url = URL.createObjectURL(thumbnailValue);
          setPreview(url);
          return () => URL.revokeObjectURL(url);
        }

        // biome-ignore lint/suspicious/noConsole: debugging scenario already covered by linter
        console.warn('Invalid file object detected, clearing thumbnail');
        form.setValue('courseInfo.thumbnail', null);
        setPreview(null);
      } else if (
        typeof thumbnailValue === 'string' &&
        thumbnailValue.trim() !== ''
      ) {
        setPreview(thumbnailValue);
      } else {
        setPreview(null);
      }
    } catch (_error) {
      form.setValue('courseInfo.thumbnail', null);
      setPreview(null);
      setUploadError('Failed to load image. Please upload again.');
    }
  }, [thumbnailValue, form]);

  return (
    <FormField
      control={form.control}
      name="courseInfo.thumbnail"
      render={({ field }) => {
        const handleFileSelect = (file: File) => {
          setUploadError('');
          if (!file.type.startsWith('image/')) {
            setUploadError('Please select an image file.');
            return;
          }
          if (file.size > 5 * 1024 * 1024) {
            setUploadError('Image size must be less than 5MB.');
            return;
          }
          field.onChange(file);
        };

        const handleRemoveImage = () => {
          field.onChange(null);
          setPreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        };

        return (
          <FormSection
            title="Course Thumbnail"
            icon={<ImageIcon size={20} />}
            className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
          >
            <FormItem>
              <FormLabel className="font-medium text-foreground">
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
                            // biome-ignore lint/suspicious/noConsole: <explanation>
                            console.error(
                              'Image failed to load, clearing preview'
                            );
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
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 hover:bg-background"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Change Image
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center backdrop-blur-sm transition-all duration-200 ${
                        isDragOver
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-background/30 hover:border-primary/50 hover:bg-background/50'
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        if (e.dataTransfer.files?.[0]) {
                          handleFileSelect(e.dataTransfer.files[0]);
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileSelect(e.target.files[0]);
                      }
                    }}
                    className="hidden"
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
