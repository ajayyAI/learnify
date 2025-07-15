import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
} from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/sonner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { LessonResource } from '@/hooks/course-form/schema';
import {
  useCreateExternalResource,
  useDeleteLessonResource,
} from '@/hooks/resource';
import { useS3Upload } from '@/hooks/upload';
import {
  confirmAssetUpload,
  createInternalResource,
} from '@/services/asset-service';
import {
  CheckCircle,
  ExternalLink,
  File,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';

interface ResourceItemProps {
  lessonId: string;
  resource: LessonResource;
  onChange: (updated: Partial<LessonResource>) => void;
  onRemove: () => void;
}

export const ResourceItem: React.FC<ResourceItemProps> = ({
  lessonId,
  resource,
  onChange,
  onRemove,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
}) => {
  const externalMutation = useCreateExternalResource(lessonId);
  const deleteMutation = useDeleteLessonResource(lessonId);
  const [isInternalUploading, setIsInternalUploading] = useState(false);

  const { uploadToSignedUrl } = useS3Upload({
    autoHandleErrors: false,
  });

  const handleFileSelect = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    const resourceTitle = resource.title || file.name;
    setIsInternalUploading(true);

    try {
      const assetResponse = await createInternalResource({
        lessonId,
        resourceTitle,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });

      if (!assetResponse.success || !assetResponse.data) {
        throw new Error(assetResponse.error || 'Failed to create resource');
      }

      const { assetId, uploadUrl, resourceId } = assetResponse.data;

      await uploadToSignedUrl(file, uploadUrl, {
        onSuccess: async () => {
          try {
            await confirmAssetUpload(assetId);
            onChange({
              assetId,
              title: resourceTitle,
              type: 'INTERNAL',
              id: resourceId,
            });
            toast.success('File uploaded');
          } catch (_error) {
            toast.error('Upload completed but failed to confirm');
          }
        },
        onError: (error) => {
          toast.error(`Upload failed: ${error.message}`);
        },
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Upload failed';
      toast.error(errorMessage);
    } finally {
      setIsInternalUploading(false);
    }
  };

  const handleSaveExternal = () => {
    if (!resource.title || !resource.externalUrl || resource.id) return;

    externalMutation.mutate(
      { resourceTitle: resource.title, externalUrl: resource.externalUrl },
      {
        onSuccess: (saved) => {
          onChange({ id: saved.id });
          toast.success('External resource saved');
        },
        onError: () => {
          toast.error('Failed to save external resource');
        },
      }
    );
  };

  const handleDelete = () => {
    if (resource.id) {
      deleteMutation.mutate(resource.id, {
        onSuccess: () => {
          toast.success('Resource removed');
        },
        onError: () => {
          toast.error('Failed to remove resource');
        },
      });
    }
    onRemove();
  };

  const isLocked = Boolean(resource.assetId || resource.id);
  const isUploading = isInternalUploading;

  if (isLocked) {
    // Saved/Locked View - Clean and simple
    return (
      <Card className="transition-colors hover:bg-muted/25">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                {resource.type === 'EXTERNAL' ? (
                  <ExternalLink size={16} className="text-muted-foreground" />
                ) : (
                  <File size={16} className="text-muted-foreground" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                {resource.type === 'EXTERNAL' ? (
                  <a
                    href={resource.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 truncate font-medium text-primary text-sm underline-offset-4 hover:underline"
                  >
                    {resource.title || resource.externalUrl}
                    <ExternalLink size={12} />
                  </a>
                ) : (
                  <span className="truncate font-medium text-foreground text-sm">
                    {resource.title}
                  </span>
                )}
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="outline" className="h-5 text-xs">
                    <CheckCircle size={10} className="mr-1 text-green-600" />
                    {resource.type === 'EXTERNAL' ? 'External Link' : 'File'}
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="text-muted-foreground hover:text-destructive"
            >
              {deleteMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Trash2 size={14} />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Editing/New Resource View - Streamlined
  return (
    <Card className="border-dashed">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Type selector */}
          <ToggleGroup
            type="single"
            value={resource.type}
            onValueChange={(val) =>
              val && onChange({ type: val as LessonResource['type'] })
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

          {/* External resource fields */}
          {resource.type === 'EXTERNAL' && (
            <div className="space-y-3">
              <Input
                placeholder="Resource title"
                value={resource.title}
                onChange={(e) => onChange({ title: e.target.value })}
              />
              <Input
                type="url"
                placeholder="https://example.com"
                value={resource.externalUrl || ''}
                onChange={(e) => onChange({ externalUrl: e.target.value })}
              />
              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 size={14} className="mr-2" />
                  Remove
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveExternal}
                  disabled={
                    externalMutation.isPending ||
                    !resource.title ||
                    !resource.externalUrl
                  }
                >
                  {externalMutation.isPending && (
                    <Loader2 size={14} className="mr-2 animate-spin" />
                  )}
                  Save Resource
                </Button>
              </div>
            </div>
          )}

          {/* Internal resource upload */}
          {resource.type === 'INTERNAL' && (
            <div className="space-y-3">
              <Input
                placeholder="Resource title (optional)"
                value={resource.title || ''}
                onChange={(e) => onChange({ title: e.target.value })}
                disabled={isUploading}
              />

              {isUploading ? (
                <Card>
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <Loader2
                        size={16}
                        className="animate-spin text-muted-foreground"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-sm">Uploading file...</p>
                        <p className="text-muted-foreground text-xs">
                          Please wait
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <FileUpload
                  onAccept={handleFileSelect}
                  maxFiles={1}
                  disabled={isUploading}
                >
                  <FileUploadDropzone className="h-24 border-2 border-dashed">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <UploadCloud
                        size={20}
                        className="text-muted-foreground"
                      />
                      <p className="text-muted-foreground text-sm">
                        <FileUploadTrigger className="text-primary underline-offset-4 hover:underline">
                          Click to select
                        </FileUploadTrigger>{' '}
                        or drag and drop a file
                      </p>
                    </div>
                  </FileUploadDropzone>
                </FileUpload>
              )}

              <div className="flex justify-start">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 size={14} className="mr-2" />
                  Remove
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
