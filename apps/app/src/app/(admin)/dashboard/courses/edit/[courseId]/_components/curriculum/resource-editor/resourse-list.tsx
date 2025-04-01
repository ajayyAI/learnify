'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { File, Link, X } from 'lucide-react';
import type { Resource } from '../types';

interface ResourceListProps {
  resources: Resource[];
  onRemove: (id: string) => void;
}

export function ResourceList({ resources, onRemove }: ResourceListProps) {
  if (resources.length === 0) return null;

  return (
    <div className="mb-4 space-y-2">
      {resources.map((resource) => (
        <div
          key={resource.id}
          className="flex items-center justify-between rounded-md border bg-background p-2"
        >
          <div className="flex items-center gap-2">
            {resource.type === 'url' ? (
              <Link className="h-4 w-4" />
            ) : (
              <File className="h-4 w-4" />
            )}
            <span>{resource.name}</span>
            {resource.type === 'url' && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="max-w-[200px] truncate text-muted-foreground text-sm"
              >
                {resource.url}
              </a>
            )}
            {resource.type === 'file' && (
              <span className="text-muted-foreground text-sm">
                {resource.fileName}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(resource.id)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
