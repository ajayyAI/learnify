'use client';

import { cn } from '@learnify/design-system/lib/utils';
import type { ResourceData } from '@learnify/types';
import { Download, Link, Loader2 } from 'lucide-react';
import type { MouseEvent } from 'react';
import { memo, useCallback, useMemo } from 'react';

interface ResourceItemProps {
  resource: ResourceData;
  isLoading: boolean;
  onClick: (resource: ResourceData, e: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Component for rendering a single resource item with optimized rendering
 */
export const ResourceItem = memo(function ResourceItem({
  resource,
  isLoading,
  onClick,
}: ResourceItemProps) {
  // Determine if resource is external based on resourceType
  const isExternal = useMemo(() => {
    if (!resource) return false;
    return resource.resourceType === 'EXTERNAL';
  }, [resource]);

  // Memoize button class names
  const buttonClassNames = useMemo(() => {
    return cn(
      'flex w-full items-center gap-2 text-left text-blue-500 text-sm hover:underline',
      'border-none outline-none focus:outline-none',
      isLoading && 'cursor-wait opacity-70'
    );
  }, [isLoading]);

  // Memoize aria label
  const ariaLabel = useMemo(() => {
    if (!resource) return '';
    return `${isExternal ? 'Open' : 'Download'} resource: ${resource.title}`;
  }, [isExternal, resource]);

  // Memoize icon component
  const IconComponent = useMemo(() => {
    if (isLoading) return Loader2;
    return isExternal ? Link : Download;
  }, [isLoading, isExternal]);

  // Memoize icon class names
  const iconClassNames = useMemo(() => {
    return cn(
      'h-3 w-3',
      isLoading ? 'animate-spin text-purple-500' : 'text-muted-foreground'
    );
  }, [isLoading]);

  // Create a stable reference to the click handler - always define hooks at the top level
  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (!resource) return;
      onClick(resource, e);
    },
    [onClick, resource]
  );

  // Early return for invalid resource
  if (!resource) {
    return null;
  }

  return (
    <li key={resource.id}>
      <button
        type="button"
        className={buttonClassNames}
        aria-label={ariaLabel}
        onClick={handleClick}
        disabled={isLoading}
      >
        <span className="flex-1">{resource.title}</span>
        <IconComponent className={iconClassNames} />
      </button>
    </li>
  );
});
