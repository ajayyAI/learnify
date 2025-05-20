'use client';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import { FileText, PlayCircle } from 'lucide-react';
import { memo, useMemo } from 'react';

interface ContentTypeIconProps {
  contentType: string;
}

// Pre-memoized icon classes to prevent recreation on every render
const ICON_CLASSES = cn(
  'duration-150',
  'h-4',
  'text-muted-foreground',
  'transition-colors',
  'w-4'
);

// Pre-defined components to avoid recreation
const VIDEO_ICON = <PlayCircle className={ICON_CLASSES} aria-hidden="true" />;
const DOCUMENT_ICON = <FileText className={ICON_CLASSES} aria-hidden="true" />;

// Memoized tooltip trigger component to prevent unnecessary re-renders
const MemoizedIconContent = memo(function MemoizedIconContent({
  contentType,
}: {
  contentType: string;
}) {
  return contentType === 'VIDEO' ? VIDEO_ICON : DOCUMENT_ICON;
});

// Custom equality function for ContentTypeIcon
const contentTypePropsAreEqual = (
  prev: ContentTypeIconProps,
  next: ContentTypeIconProps
) => {
  return prev.contentType === next.contentType;
};

/**
 * Component for rendering content type icon with optimized rendering
 */
export const ContentTypeIcon = memo(function ContentTypeIcon({
  contentType,
}: ContentTypeIconProps) {
  // Memoize content type label to prevent recalculation on re-renders
  const contentTypeLabel = useMemo(() => {
    return contentType === 'VIDEO' ? 'Video Lecture' : 'Document Lecture';
  }, [contentType]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span>
          <MemoizedIconContent contentType={contentType} />
        </span>
      </TooltipTrigger>
      <TooltipContent side="right" className="text-xs">
        {contentTypeLabel}
      </TooltipContent>
    </Tooltip>
  );
}, contentTypePropsAreEqual);
