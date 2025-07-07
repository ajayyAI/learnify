import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { LessonResource } from '@/hooks/course-form/schema';
import {
  useCreateExternalResource,
  useCreateInternalResource,
  useDeleteLessonResource,
} from '@/hooks/resource';
import { Trash2, UploadCloud } from 'lucide-react';
import type React from 'react';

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
}) => {
  const internalMutation = useCreateInternalResource(lessonId);
  const externalMutation = useCreateExternalResource(lessonId);
  const deleteMutation = useDeleteLessonResource(lessonId);

  const handleFileSelect = async (file: File) => {
    internalMutation.mutate(
      { resourceTitle: file.name, file },
      {
        onSuccess: ({ assetId }) => {
          onChange({ assetId, title: file.name, type: 'INTERNAL' });
        },
      }
    );
  };

  const handleSaveExternal = () => {
    if (!resource.title || !resource.externalUrl || resource.id) return;
    externalMutation.mutate(
      { resourceTitle: resource.title, externalUrl: resource.externalUrl },
      {
        onSuccess: (saved) => onChange({ id: saved.id }),
      }
    );
  };

  const handleDelete = () => {
    if (resource.id) {
      deleteMutation.mutate(resource.id);
    }
    onRemove();
  };

  return (
    <div className="rounded-lg border bg-background/30 p-4 backdrop-blur-sm">
      <div className="flex items-start gap-4">
        <div className="flex-1 space-y-3">
          <ToggleGroup
            type="single"
            value={resource.type}
            onValueChange={(val) =>
              val && onChange({ type: val as LessonResource['type'] })
            }
            className="mb-2"
          >
            <ToggleGroupItem value="EXTERNAL" aria-label="External link">
              External
            </ToggleGroupItem>
            <ToggleGroupItem value="INTERNAL" aria-label="Internal file">
              Internal
            </ToggleGroupItem>
          </ToggleGroup>

          <Input
            placeholder="Resource title"
            value={resource.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />

          {resource.type === 'EXTERNAL' && (
            <>
              <Input
                type="url"
                placeholder="https://example.com"
                value={resource.externalUrl || ''}
                onChange={(e) => onChange({ externalUrl: e.target.value })}
              />
              {!resource.id && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleSaveExternal}
                  disabled={externalMutation.isPending}
                >
                  Save Link
                </Button>
              )}
            </>
          )}

          {resource.type === 'INTERNAL' && !resource.assetId && (
            <>
              <input
                id={`file-${resource.title}-${resource.externalUrl}`}
                type="file"
                className="hidden"
                onChange={(e) =>
                  e.target.files?.[0] && handleFileSelect(e.target.files[0])
                }
              />
              <label
                htmlFor={`file-${resource.title}-${resource.externalUrl}`}
                className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"
              >
                <UploadCloud size={16} /> Select File
              </label>
            </>
          )}

          {resource.type === 'INTERNAL' && resource.assetId && (
            <p className="text-muted-foreground text-xs">File uploaded</p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          className="h-auto p-2 text-destructive hover:text-destructive"
        >
          <Trash2 size={16} />
        </Button>
      </div>
    </div>
  );
};
