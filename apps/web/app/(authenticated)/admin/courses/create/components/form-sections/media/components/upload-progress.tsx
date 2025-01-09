import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { cn } from '@learnify/design-system/lib/utils';
import { RefreshCw } from 'lucide-react';
import type { UploadProgress as ProgressType } from '../../../types';
import { UPLOAD_MESSAGES } from '../constants';

interface UploadProgressProps {
  progress: ProgressType;
  onRetry: () => void;
}

export function UploadProgress({ progress, onRetry }: UploadProgressProps) {
  if (progress.status === 'idle') return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {progress.status === 'uploading'
            ? UPLOAD_MESSAGES.UPLOADING
            : progress.status === 'completed'
              ? UPLOAD_MESSAGES.COMPLETE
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
      {progress.status === 'error' && (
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
