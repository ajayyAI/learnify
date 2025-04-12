'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { File, Link, Loader2, X } from 'lucide-react';
import type { Resource } from '../types';

interface ResourceListProps {
  resources: Resource[];
  onRemove: (id: string) => void;
}

export function ResourceList({ resources, onRemove }: ResourceListProps) {
  if (resources.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-4 text-center text-muted-foreground">
        <p>No resources added yet</p>
        <p className="text-sm">
          Add external links or downloadable files for students
        </p>
      </div>
    );

  const resourcesWithUniqueKeys = resources.map((resource, index) => ({
    ...resource,
    _key: resource.id ? `resource-${resource.id}` : `resource-index-${index}`,
  }));

  return (
    <div className="mb-4 space-y-2">
      {resourcesWithUniqueKeys.map((resource) => {
        const title =
          resource.resourceTitle || resource.title || 'Untitled Resource';
        const resourceType = resource.resourceType || 'INTERNAL';
        const url = resource.externalUrl || resource.url || resource.uploadUrl;
        const isPending =
          'uploadPending' in resource && resource.uploadPending === true;

        return (
          <div
            key={resource._key}
            className={`w-full rounded-md border p-2 ${
              isPending ? 'bg-gray-50/10' : 'bg-white/5'
            }`}
          >
            {isPending ? (
              <>
                <div className="mb-1 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin text-primary" />
                    <span className="truncate font-medium">{title}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(resource.id)}
                    className="ml-2 h-8 w-8 flex-shrink-0 p-0"
                    disabled={isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-1 mb-2">
                  <div className="flex items-center justify-between text-muted-foreground text-xs">
                    <span>Uploading...</span>
                    <span>Preparing upload</span>
                  </div>
                  <Progress value={0} className="h-1">
                    <div
                      className="h-full animate-pulse bg-primary"
                      style={{ width: '30%' }}
                    />
                  </Progress>
                </div>
              </>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  {resourceType === 'EXTERNAL' ? (
                    <Link className="h-4 w-4 flex-shrink-0" />
                  ) : (
                    <File className="h-4 w-4 flex-shrink-0" />
                  )}
                  <span className="truncate font-medium">{title}</span>

                  {resourceType === 'EXTERNAL' && url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 max-w-[150px] truncate text-muted-foreground text-sm underline-offset-2 hover:underline"
                    >
                      {url}
                    </a>
                  )}

                  {resourceType === 'INTERNAL' && resource.fileName && (
                    <div className="flex items-center gap-1">
                      <File className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate text-sm">
                        {resource.fileName}
                        {resource.fileSizeBytes && (
                          <span className="ml-1 text-muted-foreground/70 text-xs">
                            ({Math.round(resource.fileSizeBytes / 1024)} KB)
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(resource.id)}
                  className="mt-2 ml-0 h-8 w-8 flex-shrink-0 p-0 md:mt-0 md:ml-2"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
