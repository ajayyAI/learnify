'use client';

import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import { Calendar, Video, X } from 'lucide-react';

export type VideoStatus = 'processing' | 'failed' | 'ready';

export interface VideoStatusDisplayProps {
  status: VideoStatus;
  fileName?: string;
  uploadDate?: string;
  errorMessage?: string;
  onRetry?: () => void;
}

export function VideoStatusDisplay({
  status,
  fileName,
  uploadDate = 'Just now',
  errorMessage = 'Processing failed',
  onRetry,
}: VideoStatusDisplayProps) {
  const statusConfig = {
    processing: {
      badgeClass: 'bg-yellow-100 text-yellow-800',
      badgeText: 'Processing',
      statusText: 'Processing',
      noteText: 'This may take a few minutes',
    },
    failed: {
      badgeClass: 'bg-red-100 text-red-800',
      badgeText: 'Failed',
      statusText: 'Failed',
      noteText: 'Please try uploading again',
    },
    ready: {
      badgeClass: 'bg-green-100 text-green-800',
      badgeText: 'Ready',
      statusText: 'Ready',
      noteText: 'Video is ready to play',
    },
  };

  const config = statusConfig[status];

  return (
    <div className="rounded-md border p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center">
          <div className="mr-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Video className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h4 className="font-medium text-sm">Video Content</h4>
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Badge
                variant="outline"
                className={`text-xs ${config.badgeClass}`}
              >
                {config.badgeText}
              </Badge>
              <span>•</span>
              <span>
                {status === 'failed'
                  ? 'Upload failed'
                  : `Uploaded ${uploadDate}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-4 md:flex-row">
        {/* Video preview or status indicator */}
        <div className="w-full max-w-[240px] rounded-lg border bg-muted/60 md:w-1/3">
          {status === 'processing' ? (
            <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted">
              <div className="text-center">
                <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm">Processing video...</p>
                <p className="mt-2 text-muted-foreground text-xs">
                  This may take a few minutes
                </p>
              </div>
            </div>
          ) : status === 'failed' ? (
            <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted p-4 text-center">
              <div>
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                  <X className="h-5 w-5 text-red-600" />
                </div>
                <p className="font-medium text-sm">Video processing failed</p>
                <p className="mt-1 text-muted-foreground text-xs">
                  There was an issue processing your video.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted">
              <div className="text-center">
                <p className="text-sm">Video is ready</p>
              </div>
            </div>
          )}
        </div>

        {/* Video info */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">Status</span>
            <Badge variant="outline" className={`text-xs ${config.badgeClass}`}>
              {config.badgeText}
            </Badge>
          </div>

          {fileName && (
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">File name</span>
              <span className="text-muted-foreground text-xs">{fileName}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">Uploaded</span>
            <span className="text-muted-foreground text-xs">{uploadDate}</span>
          </div>

          {status === 'failed' ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Error</span>
              <span className="text-muted-foreground text-xs">
                {errorMessage}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Note</span>
              <span className="text-muted-foreground text-xs">
                {config.noteText}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-muted-foreground text-xs">
          <Calendar className="h-3 w-3" />
          <span>
            {status === 'failed' ? 'Upload failed' : `Uploaded ${uploadDate}`}
          </span>
        </div>

        {status === 'failed' && onRetry && (
          <div className="flex gap-2">
            <Button
              className="gap-1 border-red-200 text-red-500 hover:bg-red-50"
              onClick={onRetry}
              size="sm"
              variant="outline"
            >
              Try Again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
