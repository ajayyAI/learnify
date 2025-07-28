'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
} from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { LessonResource } from '@/hooks/course-form/schema';
import { useCourseUploadContext } from '@/providers/course-upload-provider';
import { ExternalLink, File, Plus, UploadCloud } from 'lucide-react';
import { useCallback, useState } from 'react';
import type React from 'react';

interface ResourceDialogProps {
  lessonId: string;
  onResourceAdd: (resource: LessonResource) => void;
  trigger?: React.ReactNode;
}

export function ResourceDialog({
  lessonId,
  onResourceAdd,
  trigger,
}: ResourceDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [resourceType, setResourceType] = useState<'EXTERNAL' | 'INTERNAL'>(
    'EXTERNAL'
  );
  const [title, setTitle] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { queueResourceUpload } = useCourseUploadContext();

  const resetForm = useCallback(() => {
    setResourceType('EXTERNAL');
    setTitle('');
    setExternalUrl('');
    setSelectedFile(null);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    resetForm();
  }, [resetForm]);

  const handleFileSelect = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (file) {
        setSelectedFile(file);
        if (!title) {
          setTitle(file.name);
        }
      }
    },
    [title]
  );

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  const handleSubmit = useCallback(async () => {
    if (!title.trim()) {
      toast.error('Please enter a title for the resource');
      return;
    }

    if (resourceType === 'EXTERNAL') {
      if (!externalUrl.trim()) {
        toast.error('Please enter a URL for the external resource');
        return;
      }

      try {
        new URL(externalUrl);
      } catch {
        toast.error('Please enter a valid URL');
        return;
      }

      // Add external resource immediately
      const externalResource: LessonResource = {
        type: 'EXTERNAL',
        title: title.trim(),
        externalUrl: externalUrl.trim(),
      };

      onResourceAdd(externalResource);
      handleClose();
      toast.success('External resource added.');
    } else {
      if (!selectedFile) {
        toast.error('Please select a file to upload');
        return;
      }

      try {
        // Add a placeholder resource immediately for better UX
        const placeholderResource: LessonResource = {
          type: 'INTERNAL',
          title: title.trim(),
          // No assetId yet - will be updated when upload completes
        };

        onResourceAdd(placeholderResource);

        // Check if lesson has a temporary ID
        if (lessonId.startsWith('lesson-')) {
          toast.error(
            'Please save the curriculum first before uploading resources'
          );
          return;
        }

        // Queue the resource upload with completion callback
        queueResourceUpload(
          lessonId,
          title.trim(),
          selectedFile,
          title.trim(),
          (completedUpload) => {
            // Handle upload completion - update the resource with actual asset data
            if (
              completedUpload.type === 'resource' &&
              completedUpload.assetId
            ) {
              // The resource should already be in the list, we need to update it
              // This will be handled by the resource manager's upload tracking
            }
          }
        );

        handleClose();
        toast.success('Resource upload started');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: Error logging for debugging
        console.error('Failed to start resource upload:', error);
        toast.error('Failed to start resource upload');
      }
    }
  }, [
    title,
    resourceType,
    externalUrl,
    selectedFile,
    lessonId,
    queueResourceUpload,
    onResourceAdd,
    handleClose,
  ]);

  const getMaxFileSizeText = () => {
    if (!selectedFile) return 'Various limits apply';

    const mimeType = selectedFile.type.toLowerCase();
    if (mimeType.startsWith('image/')) return 'Max 5MB';
    if (mimeType.startsWith('audio/')) return 'Max 100MB';
    if (mimeType.includes('pdf') || mimeType.includes('document'))
      return 'Max 50MB';
    return 'Max 100MB';
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            type="button"
            variant="outline"
            className="flex items-center gap-2"
          >
            <Plus size={16} />
            Add Resource
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Resource</DialogTitle>
          <DialogDescription>
            Add a supplementary resource to this lesson. Files will upload in
            the background.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Resource Type Selection */}
          <div className="space-y-2">
            <Label>Resource Type</Label>
            <ToggleGroup
              type="single"
              value={resourceType}
              onValueChange={(value) =>
                value && setResourceType(value as 'EXTERNAL' | 'INTERNAL')
              }
              className="w-full"
            >
              <ToggleGroupItem value="EXTERNAL" className="flex-1">
                <ExternalLink size={14} className="mr-2" />
                External Link
              </ToggleGroupItem>
              <ToggleGroupItem value="INTERNAL" className="flex-1">
                <File size={14} className="mr-2" />
                File Upload
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          {/* Title Field */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Enter resource title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* External URL Field */}
          {resourceType === 'EXTERNAL' && (
            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://example.com"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
            </div>
          )}

          {/* File Upload */}
          {resourceType === 'INTERNAL' && (
            <div className="space-y-2">
              <Label>File</Label>
              {selectedFile ? (
                <div className="flex items-center gap-3 rounded-md bg-muted p-3">
                  <File size={20} className="text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{selectedFile.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB •{' '}
                      {getMaxFileSizeText()}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <FileUpload
                  onAccept={handleFileSelect}
                  maxFiles={1}
                  className="w-full"
                >
                  <FileUploadDropzone className="h-24 rounded-lg border-2 border-muted-foreground/25 border-dashed bg-muted/25 transition-colors hover:bg-muted/50">
                    <div className="flex flex-col items-center justify-center gap-2 p-4">
                      <UploadCloud
                        size={20}
                        className="text-muted-foreground"
                      />
                      <div className="text-center">
                        <p className="text-sm">
                          <FileUploadTrigger className="text-primary underline-offset-4 hover:underline">
                            Click to select
                          </FileUploadTrigger>{' '}
                          or drag and drop
                        </p>
                        <p className="text-muted-foreground text-xs">
                          PDFs, documents, images, and other files
                        </p>
                      </div>
                    </div>
                  </FileUploadDropzone>
                </FileUpload>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit}>
            Add Resource
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
