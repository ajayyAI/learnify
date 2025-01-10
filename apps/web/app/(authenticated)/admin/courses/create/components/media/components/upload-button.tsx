import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ImageIcon, Loader2, Upload, Video, X } from 'lucide-react';
import type { UploadButtonProps } from '../types';

export function UploadButton({
  type,
  field,
  isUploading,
  onClick,
  onClear,
  disabled,
}: UploadButtonProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={field.value ? 'secondary' : 'outline'}
        className={cn(
          'flex-1 transition-all duration-200',
          isUploading && 'opacity-50'
        )}
        onClick={onClick}
        disabled={disabled || isUploading}
      >
        <div className="flex w-full items-center justify-center">
          {type === 'image' ? (
            <ImageIcon className="mr-2 h-4 w-4" />
          ) : (
            <Video className="mr-2 h-4 w-4" />
          )}
          {!field.value && !isUploading && <Upload className="mr-2 h-4 w-4" />}
          {isUploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          <span>
            {field.value
              ? `Change ${type === 'video' ? 'Video' : 'Thumbnail'}`
              : `Upload ${type === 'video' ? 'Video' : 'Thumbnail'}`}
          </span>
        </div>
      </Button>
      {field.value && (
        <Button
          type="button"
          variant="destructive"
          size="icon"
          onClick={onClear}
          disabled={disabled}
          className="transition-all duration-200 hover:bg-destructive/90"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
