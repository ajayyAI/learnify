import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import { useCallback, useState } from 'react';
import type React from 'react';
import type { DropZoneProps } from '../types';
import { FILE_VALIDATIONS, validateFile } from '../utils/validation';

export function DropZone({
  type,
  onFileDrop,
  disabled,
  children,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      if (e.type === 'dragenter' || e.type === 'dragover') {
        setIsDragging(true);
      } else if (e.type === 'dragleave') {
        setIsDragging(false);
      }
    },
    [disabled]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (!file) return;

      const validation = FILE_VALIDATIONS[type];
      const error = validateFile(file, validation);

      if (error) {
        toast.error('Invalid file', { description: error });
        return;
      }

      onFileDrop(file);
    },
    [type, onFileDrop, disabled]
  );

  return (
    // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={cn(
        'relative rounded-lg border-2 border-dashed transition-colors duration-200',
        isDragging
          ? 'border-primary bg-muted/50'
          : 'border-muted-foreground/25',
        disabled && 'cursor-not-allowed opacity-60'
      )}
    >
      {isDragging && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary/10 backdrop-blur-sm">
          <p className="font-medium text-sm">Drop your file here</p>
        </div>
      )}
      {children}
    </div>
  );
}
