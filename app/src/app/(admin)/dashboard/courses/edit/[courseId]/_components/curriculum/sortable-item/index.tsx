'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type React from 'react';

interface SortableItemProps {
  id: string;
  children: React.ReactNode;
}

export function SortableItem({ id, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    over,
  } = useSortable({
    id,
    animateLayoutChanges: () => false, // Disable automatic layout animations
    transition: {
      duration: 300,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.8 : 1,
    position: 'relative' as const,
  };

  const isOver = over?.id === id;
  const classes = [
    'group',
    'relative',
    'sortable-item',
    isDragging ? 'pointer-events-none' : '',
    isOver ? 'drop-target' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={classes}
      {...attributes}
      {...listeners}
      data-id={id}
      data-is-dragging={isDragging || undefined}
      data-is-over={isOver || undefined}
    >
      {children}
    </div>
  );
}
