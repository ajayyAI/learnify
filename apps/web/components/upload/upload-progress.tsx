import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import { RefreshCw } from 'lucide-react';
import { useEffect } from 'react';
import type { UploadProgressProps } from './types';

export function UploadProgress({
  progress,
  onRetry,
  showToast = true,
}: UploadProgressProps) {
  useEffect(() => {
    if (!showToast) return;

    const toastId = 'upload-progress';

    if (progress.status === 'uploading') {
      toast.loading('Uploading file...', {
        id: toastId,
        description: `${progress.progress}% complete`,
      });
    } else if (progress.status === 'completed') {
      toast.success('Upload complete', {
        id: toastId,
      });
    } else if (progress.status === 'error' && progress.error) {
      toast.error('Upload failed', {
        id: toastId,
        description: progress.error,
      });
    }

    return () => {
      toast.dismiss(toastId);
    };
  }, [progress.status, progress.progress, progress.error, showToast]);

  if (progress.status === 'idle') return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {progress.status === 'uploading'
            ? 'Uploading...'
            : progress.status === 'completed'
              ? 'Upload complete'
              : progress.error}
        </span>
        {progress.status === 'uploading' && (
          <span className="font-medium">{progress.progress}%</span>
        )}
      </div>
      <Progress
        value={progress.progress}
        className={cn(
          'h-1.5 transition-colors duration-200',
          progress.status === 'completed' && 'bg-green-500'
        )}
      />
      {progress.status === 'error' && onRetry && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRetry}
          className="mt-2"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      )}
    </div>
  );
}
