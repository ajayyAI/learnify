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
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { toast } from '@/components/ui/sonner';
import type { LessonResource } from '@/hooks/course-form/schema';
import { useUnifiedUpload } from '@/hooks/upload/use-unified-upload';
import { ExternalLink, File, Plus, UploadCloud } from 'lucide-react';
import { useCallback, useState } from 'react';

interface ResourceDialogProps {
  lessonId: string;
  onResourceAdd: (resource: LessonResource) => void;
  trigger?: React.ReactNode;
}

export function ResourceDialog({ lessonId, onResourceAdd, trigger }: ResourceDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [resourceType, setResourceType] = useState<'EXTERNAL' | 'INTERNAL'>('EXTERNAL');
  const [title, setTitle] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const uploadService = useUnifiedUpload();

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

  const handleFileSelect = useCallback((files: File[]) => {
    const file = files[0];
    if (file) {
      setSelectedFile(file);
      if (!title) {
        setTitle(file.name);
      }
    }
  }, [title]);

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

      // Add external resource immediately (will be saved when user hits Save)
      const externalResource: LessonResource = {
        type: 'EXTERNAL',
        title: title.trim(),
        externalUrl: externalUrl.trim(),
        _pendingConfirmation: true, // Mark as pending for save
      };

      onResourceAdd(externalResource);
      handleClose();
      toast.success('External resource added. It will be saved when you save the course.');
    } else {
      if (!selectedFile) {
        toast.error('Please select a file to upload');
        return;
      }

      try {
        // Queue the upload
        const uploadId = await uploadService.queueUpload(
          lessonId,
          selectedFile,
          'RESOURCE',
          {
            title: title.trim(),
            onComplete: (result) => {
              // Update the resource with the completed upload
              onResourceAdd({
                id: result.resourceId,
                type: 'INTERNAL',
                title: title.trim(),
                assetId: result.assetId,
                _uploadId: uploadId,
              });
            },
            onError: (error) => {
              // Update the resource with error state
              onResourceAdd({
                type: 'INTERNAL',
                title: title.trim(),
                _uploadId: uploadId,
                _uploadError: error,
              });
            },
          }
        );

        // Add resource immediately with upload tracking
        const internalResource: LessonResource = {
          type: 'INTERNAL',
          title: title.trim(),
          _uploadId: uploadId,
          _pendingConfirmation: true,
        };

        onResourceAdd(internalResource);
        handleClose();
        toast.success('File upload started. You can track progress in the resource list.');
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Upload failed';
        toast.error(`Failed to start upload: ${errorMessage}`);
      }
    }
  }, [title, resourceType, externalUrl, selectedFile, lessonId, uploadService, onResourceAdd, handleClose]);

  const getMaxFileSize = () => {
    if (!selectedFile) return 0;
    return uploadService.getFileSizeLimit(selectedFile, 'RESOURCE');
  };

  const getMaxFileSizeText = () => {
    if (!selectedFile) return 'Various limits apply';
    
    const maxSize = getMaxFileSize();
    if (maxSize >= 1024 * 1024 * 1024) {
      return `Max ${(maxSize / (1024 * 1024 * 1024)).toFixed(0)}GB`;
    }
    return `Max ${(maxSize / (1024 * 1024)).toFixed(0)}MB`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button type="button" variant="outline" className="flex items-center gap-2">
            <Plus size={16} />
            Add Resource
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Resource</DialogTitle>
          <DialogDescription>
            Add a supplementary resource to this lesson. Files will upload in the background.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Resource Type Selection */}
          <div className="space-y-2">
            <Label>Resource Type</Label>
            <ToggleGroup
              type="single"
              value={resourceType}
              onValueChange={(value) => value && setResourceType(value as 'EXTERNAL' | 'INTERNAL')}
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
                <div className="flex items-center gap-3 p-3 bg-muted rounded-md">
                  <File size={20} className="text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {getMaxFileSizeText()}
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
                  <FileUploadDropzone className="h-24 border-2 border-dashed border-muted-foreground/25 rounded-lg bg-muted/25 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col items-center justify-center gap-2 p-4">
                      <UploadCloud size={20} className="text-muted-foreground" />
                      <div className="text-center">
                        <p className="text-sm">
                          <FileUploadTrigger className="text-primary underline-offset-4 hover:underline">
                            Click to select
                          </FileUploadTrigger>{' '}
                          or drag and drop
                        </p>
                        <p className="text-xs text-muted-foreground">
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