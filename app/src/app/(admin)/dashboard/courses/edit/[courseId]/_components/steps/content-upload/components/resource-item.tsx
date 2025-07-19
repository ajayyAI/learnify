'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { LessonResource } from '@/hooks/course-form/schema';
import { useUnifiedUpload } from '@/hooks/upload/use-unified-upload';
import { cn } from '@/lib/utils';
import { 
  CheckCircle, 
  ExternalLink, 
  File, 
  Loader2, 
  RefreshCw, 
  Trash2, 
  X 
} from 'lucide-react';
import { useCallback } from 'react';

interface ResourceItemProps {
  resource: LessonResource;
  index: number;
  onRemove: (index: number) => void;
  onUpdate?: (index: number, updates: Partial<LessonResource>) => void;
}

export function ResourceItem({ 
  resource, 
  index, 
  onRemove, 
  onUpdate 
}: ResourceItemProps) {
  const uploadService = useUnifiedUpload();
  
  // Get upload state if this resource is being uploaded
  const uploadState = resource._uploadId ? uploadService.getUploadState(resource._uploadId) : null;

  // Determine resource status
  const getResourceStatus = () => {
    // Priority 1: Upload error
    if (resource._uploadError) {
      return {
        type: 'failed',
        message: resource._uploadError,
        canRetry: true,
        canRemove: true,
      };
    }

    // Priority 2: Active upload
    if (uploadState && uploadState.status !== 'idle') {
      return {
        type: uploadState.status,
        progress: uploadState.progress,
        canRetry: uploadState.status === 'failed',
        canRemove: uploadState.status === 'failed',
        canCancel: ['preparing', 'uploading'].includes(uploadState.status),
      };
    }

    // Priority 3: Pending confirmation (will be saved when user hits Save)
    if (resource._pendingConfirmation) {
      return {
        type: 'pending',
        message: 'Will be saved when you save the course',
        canRemove: true,
      };
    }

    // Priority 4: Saved resource
    if (resource.id) {
      return {
        type: 'saved',
        message: 'Saved',
        canRemove: true,
      };
    }

    // Priority 5: Unknown state
    return {
      type: 'unknown',
      message: 'Unknown status',
      canRemove: true,
    };
  };

  const status = getResourceStatus();

  // Handle retry upload
  const handleRetry = useCallback(() => {
    if (resource._uploadId) {
      uploadService.retryUpload(resource._uploadId);
    }
  }, [resource._uploadId, uploadService]);

  // Handle cancel upload
  const handleCancel = useCallback(() => {
    if (resource._uploadId) {
      uploadService.cancelUpload(resource._uploadId);
      onUpdate?.(index, { _uploadId: undefined });
    }
  }, [resource._uploadId, uploadService, onUpdate, index]);

  // Get status badge
  const getStatusBadge = () => {
    switch (status.type) {
      case 'preparing':
        return (
          <Badge variant="secondary" className="text-xs">
            <Loader2 size={10} className="mr-1 animate-spin" />
            Preparing
          </Badge>
        );
      case 'uploading':
        return (
          <Badge variant="secondary" className="text-xs">
            <Loader2 size={10} className="mr-1 animate-spin" />
            {Math.round(status.progress || 0)}%
          </Badge>
        );
      case 'processing':
        return (
          <Badge variant="secondary" className="text-xs">
            <Loader2 size={10} className="mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case 'ready':
        return (
          <Badge variant="default" className="text-xs">
            <CheckCircle size={10} className="mr-1" />
            Ready
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive" className="text-xs">
            <X size={10} className="mr-1" />
            Failed
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="text-xs">
            <Loader2 size={10} className="mr-1 animate-spin" />
            Pending
          </Badge>
        );
      case 'saved':
        return (
          <Badge variant="default" className="text-xs">
            <CheckCircle size={10} className="mr-1" />
            Saved
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Unknown
          </Badge>
        );
    }
  };

  // Get border color based on status
  const getBorderColor = () => {
    if (status.type === 'failed') return 'border-destructive/50';
    if (status.type === 'ready' || status.type === 'saved') return 'border-green-200';
    if (['preparing', 'uploading', 'processing'].includes(status.type)) return 'border-blue-200';
    return 'border-border';
  };

  return (
    <Card className={cn('transition-colors', getBorderColor())}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Resource Icon */}
          <div className="flex-shrink-0 mt-1">
            {resource.type === 'EXTERNAL' ? (
              <ExternalLink size={16} className="text-muted-foreground" />
            ) : (
              <File size={16} className="text-muted-foreground" />
            )}
          </div>

          {/* Resource Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{resource.title}</p>
                
                {/* Resource URL/Info */}
                {resource.type === 'EXTERNAL' && resource.externalUrl && (
                  <p className="text-xs text-muted-foreground truncate mt-1">
                    {resource.externalUrl}
                  </p>
                )}
                
                {resource.type === 'INTERNAL' && resource.asset && (
                  <p className="text-xs text-muted-foreground truncate mt-1">
                    {resource.asset.fileName}
                  </p>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {getStatusBadge()}
                
                {/* Action Buttons */}
                {status.canCancel && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCancel}
                    className="h-6 w-6 p-0"
                  >
                    <X size={12} />
                  </Button>
                )}
                
                {status.canRetry && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRetry}
                    className="h-6 w-6 p-0"
                  >
                    <RefreshCw size={12} />
                  </Button>
                )}
                
                {status.canRemove && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(index)}
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={12} />
                  </Button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {status.type === 'uploading' && typeof status.progress === 'number' && (
              <div className="mt-2">
                <Progress value={status.progress} className="h-1" />
              </div>
            )}

            {/* Status Message */}
            {status.message && (
              <p className={cn(
                "text-xs mt-1",
                status.type === 'failed' ? 'text-destructive' : 'text-muted-foreground'
              )}>
                {status.message}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 