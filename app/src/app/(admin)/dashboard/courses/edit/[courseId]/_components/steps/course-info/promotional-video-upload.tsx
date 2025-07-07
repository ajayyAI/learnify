'use client';

import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { Film, Lightbulb, Trash2, Video } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const PromotionalVideoUpload: React.FC = () => {
  const { form } = useCourseForm();
  const [dragActive, setDragActive] = useState(false);

  // Drag and drop handlers
  const handleFileDrop = (
    e: React.DragEvent<HTMLButtonElement>,
    field: { value: File | null; onChange: (value: File | null) => void }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      field.onChange(e.dataTransfer.files[0]);
    }
  };

  const handleDrag = (
    e: React.DragEvent<HTMLButtonElement>,
    active: boolean
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(active);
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
                    <video
                      src={URL.createObjectURL(field.value)}
                      controls
                      className="h-full w-full object-cover"
                    >
                      <track
                        kind="captions"
                        src=""
                        srcLang="en"
                        label="English captions"
                        default
                      />
                    </video>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => field.onChange(null)}
                      className="rounded-xl"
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
                      : 'border-border bg-background/20 hover:border-primary/50'
                  )}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const fileInput = document.createElement('input');
                      fileInput.type = 'file';
                      fileInput.accept = 'video/*';
                      fileInput.onchange = (ev) => {
                        const file = (ev.target as HTMLInputElement).files?.[0];
                        if (file) {
                          field.onChange(file);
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
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = 'video/*';
                    fileInput.onchange = (ev) => {
                      const file = (ev.target as HTMLInputElement).files?.[0];
                      if (file) {
                        field.onChange(file);
                      }
                    };
                    fileInput.click();
                  }}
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
                    MP4, WebM or MOV • 2-5 minutes • Max 500MB
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Drag and drop or click to browse
                  </p>
                </button>
              )}
            </FormControl>
            <FormMessage />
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
              key benefits students will gain.
            </p>
          </div>
        </div>
      </div>
    </FormSection>
  );
};

export default PromotionalVideoUpload;
