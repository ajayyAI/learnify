'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Plus } from 'lucide-react';

interface HoverAddButtonProps {
  onClick: () => void;
  type: 'chapter' | 'lesson';
  className?: string;
}

/**
 * A button that appears on hover between items to add new content
 * @param onClick - Function to call when button is clicked
 * @param type - Type of content to add (chapter or lesson)
 * @param className - Additional CSS classes to apply
 */
export function HoverAddButton({
  onClick,
  type,
  className = '',
}: HoverAddButtonProps) {
  return (
    <div
      className={`relative z-10 my-2 h-6 overflow-visible opacity-0 transition-opacity duration-200 hover:opacity-100 ${className}`}
      data-hover-button-type={type}
    >
      <div className="absolute right-0 left-0">
        <Button
          variant="outline"
          size="sm"
          className="h-6 w-6 rounded-full border-dashed bg-transparent p-0 hover:bg-muted/20"
          onClick={onClick}
          aria-label={`Add ${type}`}
        >
          <Plus className="h-3 w-3 text-white" />
          <span className="sr-only">Add {type}</span>
        </Button>
      </div>
    </div>
  );
}
