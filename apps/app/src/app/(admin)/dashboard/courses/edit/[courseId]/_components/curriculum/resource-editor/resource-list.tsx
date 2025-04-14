'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import {
  type ResourceContentType,
  ResourceType,
} from '@learnify/types/src/course/resource';
import { File, Link, Loader2, X } from 'lucide-react';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface UIResourceBase {
  id: string;
  _key?: string;
  title: string;
  uploadPending?: boolean;
}

interface UIExternalResource extends UIResourceBase {
  resourceType: ResourceType.EXTERNAL;
  externalUrl: string;
}

interface UIInternalResource extends UIResourceBase {
  resourceType: ResourceType.INTERNAL;
  fileName?: string;
  fileSizeBytes?: number;
  uploadUrl?: string;
  assetId?: string;
  contentType?: ResourceContentType;
}

// Legacy resource with resourceTitle
interface LegacyResourceExt extends Partial<UIResourceBase> {
  id?: string;
  resourceTitle?: string;
  resourceType?: string;
  externalUrl?: string;
  url?: string;
  uploadUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
}

type UIResource = UIExternalResource | UIInternalResource | LegacyResourceExt;

interface ResourceListProps {
  resources: UIResource[];
  onRemove: (id: string) => void;
}

export function ResourceList({ resources, onRemove }: ResourceListProps) {
  if (resources.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-4 text-center text-muted-foreground">
        <p>No resources added yet</p>
        <p className="text-sm">
          Add external links or downloadable files for students
        </p>
      </div>
    );
  }

  const resourcesWithUniqueKeys = resources.map((resource, index) => ({
    ...resource,
    _key: resource.id ? `resource-${resource.id}` : `resource-index-${index}`,
  }));

  return (
    <div className="mb-4 space-y-2">
      {resourcesWithUniqueKeys.map((resource) => (
        <ResourceItem
          key={resource._key}
          resource={resource}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

interface ResourceItemProps {
  resource: UIResource;
  onRemove: (id: string) => void;
}

function ResourceItem({ resource, onRemove }: ResourceItemProps) {
  const title =
    resource.title ||
    ('resourceTitle' in resource ? resource.resourceTitle : '') ||
    'Untitled Resource';

  const isPending =
    'uploadPending' in resource && resource.uploadPending === true;

  const isExternal =
    resource.resourceType === ResourceType.EXTERNAL ||
    ('externalUrl' in resource && !!resource.externalUrl);

  if (!resource.id) {
    return null;
  }

  if (isPending) {
    return (
      <div className="w-full rounded-md border bg-gray-50/10 p-2">
        <div className="mb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin text-primary" />
            <span className="truncate font-medium">{title}</span>
          </div>
          <Button
            className="ml-2 h-8 w-8 flex-shrink-0 p-0"
            disabled
            onClick={() => onRemove(resource.id as string)}
            size="sm"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-1 mb-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Uploading...</span>
            <span>Preparing upload</span>
          </div>
          <Progress className="h-1" value={0}>
            <div
              className="h-full animate-pulse bg-primary"
              style={{ width: '30%' }}
            />
          </Progress>
        </div>
      </div>
    );
  }

  return renderResourceItem(resource, isExternal, title, onRemove);
}

function renderResourceItem(
  resource: UIResource,
  isExternal: boolean,
  title: string,
  onRemove: (id: string) => void
) {
  const url = isExternal
    ? ('externalUrl' in resource ? resource.externalUrl : '') ||
      ('url' in resource ? resource.url : '')
    : 'uploadUrl' in resource
      ? resource.uploadUrl
      : '';

  const fileName = 'fileName' in resource ? resource.fileName : '';
  const fileSizeBytes =
    'fileSizeBytes' in resource ? resource.fileSizeBytes : undefined;

  return (
    <div className="w-full rounded-md border bg-white/5 p-2">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 overflow-hidden">
          {isExternal ? (
            <Link className="h-4 w-4 flex-shrink-0" />
          ) : (
            <File className="h-4 w-4 flex-shrink-0" />
          )}
          <span className="truncate font-medium">{title}</span>

          {isExternal && url && renderExternalLink(url)}

          {!isExternal && fileName && renderFileInfo(fileName, fileSizeBytes)}
        </div>
        <Button
          className="mt-2 ml-0 h-8 w-8 flex-shrink-0 p-0 md:mt-0 md:ml-2"
          onClick={() => onRemove(resource.id as string)}
          size="sm"
          variant="ghost"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function renderExternalLink(url: string) {
  return (
    <a
      className="ml-2 max-w-[150px] truncate text-muted-foreground text-sm underline-offset-2 hover:underline"
      href={url}
      rel="noopener noreferrer"
      target="_blank"
    >
      {url}
    </a>
  );
}

function renderFileInfo(fileName: string, fileSizeBytes?: number) {
  return (
    <div className="flex items-center gap-1">
      <span className="max-w-[220px] truncate text-muted-foreground text-sm">
        {fileName}
        {fileSizeBytes && (
          <span className="ml-1 text-xs ">
            ({formatFileSize(fileSizeBytes)})
          </span>
        )}
      </span>
    </div>
  );
}
