import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import type { SupportedFileType } from '@learnify/types';
import { useCallback, useState } from 'react';
import type { DragEvent, KeyboardEvent } from 'react';
import type { DropZoneProps } from './types';

export function DropZone({
  onFileDrop,
  disabled,
  validationRules,
  children,
  className,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const validateFile = useCallback(
    (file: File): string | null => {
      if (file.size > validationRules.maxSize) {
        return `File too large. Maximum size: ${validationRules.maxSize / (1024 * 1024)}MB`;
      }

      const fileType = file.type as SupportedFileType;
      if (!validationRules.acceptedTypes.includes(fileType)) {
        return `Invalid file type. Accepted types: ${validationRules.acceptedExtensions.join(', ')}`;
      }

      return null;
    },
    [validationRules]
  );

  const handleDrag = useCallback(
    (e: DragEvent) => {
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
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      setIsDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;

      const error = validateFile(file);
      if (error) {
        toast.error('Invalid file', { description: error });
        return;
      }

      onFileDrop(file);
    },
    [disabled, validateFile, onFileDrop]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        // Trigger file input click
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = validationRules.acceptedExtensions.join(',');
        fileInput.onchange = (event) => {
          const file = (event.target as HTMLInputElement).files?.[0];
          if (!file) return;

          const error = validateFile(file);
          if (error) {
            toast.error('Invalid file', { description: error });
            return;
          }

          onFileDrop(file);
        };
        fileInput.click();
      }
    },
    [disabled, validationRules.acceptedExtensions, validateFile, onFileDrop]
  );

  return (
    <div
      // biome-ignore lint/a11y/useSemanticElements: <explanation>
      role="button"
      tabIndex={disabled ? -1 : 0}
      className={cn(
        'relative rounded-lg border-2 border-muted border-dashed transition-colors',
        isDragging && 'border-primary/50 bg-muted/50',
        disabled && 'cursor-not-allowed opacity-60',
        !disabled && 'cursor-pointer hover:border-primary/50 hover:bg-muted/50',
        className
      )}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onKeyDown={handleKeyDown}
      aria-disabled={disabled}
    >
      {children}
    </div>
  );
}
