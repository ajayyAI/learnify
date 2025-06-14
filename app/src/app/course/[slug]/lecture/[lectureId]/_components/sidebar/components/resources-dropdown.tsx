'use client';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useResourceDownload } from '@/hooks/resource';
import { cn } from '@/lib/utils';
import type { ResourceData } from '@/types';
import { FolderOpen } from 'lucide-react';
import type { MouseEvent } from 'react';
import { memo, useCallback, useState } from 'react';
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
  'rounded-full',
  'cursor-pointer',
  'z-10', // Ensure button is above other elements
  'h-8',
  'w-8',
  'flex',
  'items-center',
  'justify-center'
);

const ICON_CLASS_NAMES = cn('h-4', 'text-muted-foreground', 'w-4');
const LIST_CLASS_NAMES =
  'flex flex-col space-y-1 rounded-md bg-background p-2 shadow-md';

// Memoized folder icon to prevent unnecessary re-renders
const MemoizedFolderIcon = memo(function MemoizedFolderIcon() {
  return <FolderOpen className={ICON_CLASS_NAMES} />;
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

  // State to control dropdown open/close
  const [isOpen, setIsOpen] = useState(false);

  // Prevent event propagation to parent elements
  const handleClick = useCallback((e: MouseEvent<HTMLElement>) => {
    e.stopPropagation();
  }, []);

  // Early return for no resources
  if (!resources || resources.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className={BUTTON_CLASS_NAMES}
            onClick={handleClick}
            aria-label="Resources"
          >
            <MemoizedFolderIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[100] w-72 rounded-md border bg-background p-2 shadow-md"
          align="end"
          side="bottom"
          sideOffset={5}
          onClick={handleClick}
        >
          <div className="p-1">
            <h4 className="mb-2 px-2 font-medium text-gray-200 text-sm">
              Resources
            </h4>
            <div className="mb-2 border-border border-t" />
            <div className="max-h-[300px] overflow-y-auto">
              <MemoizedResourceList
                resources={resources}
                isResourceLoading={isResourceLoading}
                onClick={handleResourceClick}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}, resourcesDropdownPropsAreEqual);
