'use client';

import { DropDown } from '@/components/global/drop-down';
import { useResourceDownload } from '@/hooks/resource';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import type { ResourceData } from '@learnify/types';
import { FolderOpen } from 'lucide-react';
import type { MouseEvent } from 'react';
import { memo, useCallback, useMemo } from 'react';
import { ResourceItem } from './resource-item';

interface ResourcesDropdownProps {
  resources?: ResourceData[];
}

// Pre-computed class names to avoid recreation on every render
const BUTTON_CLASS_NAMES = cn(
  'bg-transparent',
  'focus:outline-none',
  'focus-visible:ring-2',
  'focus-visible:ring-purple-400',
  'hover:bg-muted/90',
  'p-2',
  'rounded-full'
);

const ICON_CLASS_NAMES = cn('h-4', 'text-muted-foreground', 'w-4');
const LIST_CLASS_NAMES =
  'flex flex-col space-y-1 rounded-md bg-background p-2 shadow-md';

// Memoized folder icon to prevent unnecessary re-renders
const MemoizedFolderIcon = memo(function MemoizedFolderIcon() {
  return <FolderOpen className={ICON_CLASS_NAMES} />;
});

// Memoized button component to prevent unnecessary re-renders
const MemoizedButton = memo(function MemoizedButton({
  onClick,
}: {
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <Button
      asChild
      variant="ghost"
      className={BUTTON_CLASS_NAMES}
      aria-label="Download resources"
      onClick={onClick}
    >
      <span>
        <MemoizedFolderIcon />
      </span>
    </Button>
  );
});

// Memoized resource list component
const MemoizedResourceList = memo(function MemoizedResourceList({
  resources,
  isResourceLoading,
  onClick,
}: {
  resources: ResourceData[];
  isResourceLoading: (id: string) => boolean;
  onClick: (resource: ResourceData, e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <ul className={LIST_CLASS_NAMES}>
      {resources.map((resource) => (
        <ResourceItem
          key={resource.id}
          resource={resource}
          isLoading={resource.id ? isResourceLoading(resource.id) : false}
          onClick={onClick}
        />
      ))}
    </ul>
  );
});

// Custom equality function for ResourcesDropdown
const resourcesDropdownPropsAreEqual = (
  prev: ResourcesDropdownProps,
  next: ResourcesDropdownProps
) => {
  // If both are undefined or null, they're equal
  if (!prev.resources && !next.resources) return true;

  // If only one is undefined or null, they're not equal
  if (!prev.resources || !next.resources) return false;

  // If lengths differ, they're not equal
  if (prev.resources.length !== next.resources.length) return false;

  // Compare each resource by ID
  return prev.resources.every((prevResource, index) => {
    // Since we've already checked that next.resources exists and lengths match
    // we can safely access the index, but we'll use a type-safe approach
    const nextResources = next.resources || [];
    const nextResource = nextResources[index];
    return prevResource.id === nextResource?.id;
  });
};

/**
 * Component for rendering resources dropdown with optimized rendering
 */
export const ResourcesDropdown = memo(function ResourcesDropdown({
  resources,
}: ResourcesDropdownProps) {
  const { downloadResource, isResourceLoading } = useResourceDownload();

  // Memoize tooltip content
  const tooltipContent = useMemo(() => {
    if (!resources || resources.length === 0) return '';
    return resources.length === 1
      ? '1 resource available'
      : `${resources.length} resources available`;
  }, [resources]);

  // Create a stable reference to the click handler
  const handleResourceClick = useCallback(
    (resource: ResourceData, e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();

      // Skip if no resources
      if (!resources || resources.length === 0) return;

      // Prevent duplicate downloads if already loading
      if (resource.id && isResourceLoading(resource.id)) {
        return;
      }

      if (resource.resourceType === 'EXTERNAL' && resource.externalUrl) {
        // For external resources, open the URL in a new tab
        window.open(resource.externalUrl, '_blank');
      } else if (resource.resourceType === 'INTERNAL' && resource.id) {
        // For internal resources, use the download hook
        downloadResource(resource.id);
      }
    },
    [downloadResource, isResourceLoading, resources]
  );

  // Prevent dropdown click from propagating to parent
  const handleDropdownClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
    },
    []
  );

  // Early return for no resources
  if (!resources || resources.length === 0) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DropDown
          title="Resources"
          trigger={<MemoizedButton onClick={handleDropdownClick} />}
        >
          <MemoizedResourceList
            resources={resources}
            isResourceLoading={isResourceLoading}
            onClick={handleResourceClick}
          />
        </DropDown>
      </TooltipTrigger>
      <TooltipContent side="left" className="text-xs">
        {tooltipContent}
      </TooltipContent>
    </Tooltip>
  );
}, resourcesDropdownPropsAreEqual);
