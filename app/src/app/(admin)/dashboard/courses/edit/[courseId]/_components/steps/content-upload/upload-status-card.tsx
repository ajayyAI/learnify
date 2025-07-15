import { VideoPlayer } from '@/components/global/video-player';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  AlertTriangle,
  CheckCircle,
  Loader2,
  RefreshCw,
  Upload,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import type React from 'react';

interface UploadStatusCardProps {
  status:
    | 'idle'
    | 'preparing'
    | 'uploading'
    | 'processing'
    | 'failed'
    | 'ready-preview'
    | 'ready-no-preview';
  lessonTitle: string;
  progress?: number;
  error?: string;
  playbackId?: string;
  playbackToken?: string;
  thumbnailToken?: string;
  onCancel?: () => void;
  onRetry?: () => void;
}

/**
 * Production-ready upload status card with retry functionality
 */
export const UploadStatusCard: React.FC<UploadStatusCardProps> = ({
  status,
  lessonTitle,
  progress = 0,
  error,
  playbackId,
  playbackToken,
  thumbnailToken,
  onCancel,
  onRetry,
}) => {
  if (status === 'idle') {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Video size={24} className="text-muted-foreground" />
            </div>
            <CardTitle className="text-base">No video uploaded</CardTitle>
            <CardDescription className="mt-1">
              Upload your lesson video to see status and preview here.
            </CardDescription>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'preparing') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Preparing Upload</CardTitle>
            <Badge variant="secondary">
              <Loader2 size={12} className="mr-1 animate-spin" />
              Preparing
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <Upload size={20} className="text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Getting ready to upload</p>
              <p className="mt-1 text-muted-foreground text-xs">
                Setting up secure upload to Mux cloud...
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'uploading') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Uploading Video</CardTitle>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary">
                <Loader2 size={12} className="mr-1 animate-spin" />
                {Math.round(progress)}%
              </Badge>
              {onCancel && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  className="h-6 px-2 text-muted-foreground hover:text-destructive"
                >
                  <X size={14} />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={progress} className="h-2" />
          <div className="flex items-start space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <Upload size={20} className="text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Uploading to Mux cloud</p>
              <p className="mt-1 text-muted-foreground text-xs">
                {Math.round(progress)}% complete • {lessonTitle}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'processing') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Processing Video</CardTitle>
            <Badge variant="secondary">
              <Loader2 size={12} className="mr-1 animate-spin" />
              Processing
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <Loader2
                size={20}
                className="animate-spin text-muted-foreground"
              />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Video is being processed</p>
              <p className="mt-1 text-muted-foreground text-xs">
                This typically takes a few minutes. Processing will complete
                automatically.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'failed') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Upload Failed</CardTitle>
            <Badge variant="destructive">
              <XCircle size={12} className="mr-1" />
              Failed
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <XCircle size={20} className="text-destructive" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Upload failed</p>
              {error ? (
                <p className="mt-1 text-destructive text-xs">{error}</p>
              ) : (
                <p className="mt-1 text-muted-foreground text-xs">
                  Please try uploading again or contact support if the problem
                  persists.
                </p>
              )}
            </div>
          </div>

          {onRetry && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="text-muted-foreground hover:text-foreground"
              >
                <RefreshCw size={14} className="mr-2" />
                Try Again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  if (status === 'ready-no-preview') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Video Ready</CardTitle>
            <Badge variant="secondary">
              <AlertTriangle size={12} className="mr-1" />
              Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <AlertTriangle size={20} className="text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Preview unavailable</p>
              <p className="mt-1 text-muted-foreground text-xs">
                Video processed successfully but preview not available. Students
                can still access the video.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'ready-preview' && playbackId && playbackToken) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Video Preview</CardTitle>
            <Badge>
              <CheckCircle size={12} className="mr-1" />
              Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="aspect-video w-full overflow-hidden rounded-lg border bg-muted">
            <VideoPlayer
              playbackId={playbackId}
              title={lessonTitle}
              playbackToken={playbackToken}
              thumbnailToken={thumbnailToken}
              autoPlay={false}
              onError={(error: Error) => {
                // biome-ignore lint/suspicious/noConsole: <explanation>
                console.error('Video preview error:', error);
              }}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
          <div className="flex items-start space-x-3">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">
              <CheckCircle size={14} className="text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-muted-foreground text-sm">
                Video is ready for students. This is how it will appear in the
                lesson.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
};
