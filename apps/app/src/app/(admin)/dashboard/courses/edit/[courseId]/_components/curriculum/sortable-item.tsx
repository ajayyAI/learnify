'use client';

import type React from 'react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableItemProps {
  id: string;
  type: 'chapter' | 'lesson';
  children: React.ReactNode;
}

/**
 * A sortable item component that wraps content with drag-and-drop functionality
 * @param id - Unique identifier for the sortable item
 * @param type - Type of content (chapter or lesson)
 * @param children - Content to be wrapped
 */
export function SortableItem({ id, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.8 : 1,
    position: 'relative' as const,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative"
      {...attributes}
      {...listeners}
    >
      {children}
    </div>
  );
}
