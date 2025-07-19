'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { LessonResource } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { ExternalLink, File, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge, type StatusType } from './status-badge';

interface ResourceItemProps {
  resource: LessonResource;
  index: number;
  onRemove: (index: number) => void;
  onUpdate?: (index: number, updates: Partial<LessonResource>) => void;
}

export function ResourceItem({ resource, index, onRemove }: ResourceItemProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Determine resource status - simplified
  const getResourceStatus = () => {
    if (resource.type === 'INTERNAL') {
      if (resource.assetId) {
        return {
          type: 'saved',
          message: 'Upload completed',
          canRemove: true,
        };
      } else {
        return {
          type: 'uploading',
          message: 'Uploading...',
          canRemove: true,
        };
      }
    }

    if (resource.type === 'EXTERNAL') {
      if (resource.externalUrl) {
        return {
          type: 'saved',
          message: 'Ready to save',
          canRemove: true,
        };
      } else {
        return {
          type: 'incomplete',
          message: 'URL required',
          canRemove: true,
        };
      }
    }

    return {
      type: 'pending',
      message: 'Will be saved when you save the course',
      canRemove: true,
    };
  };

  const status = getResourceStatus();

  // Map status types to our standard types
  const getStatusType = (): StatusType => {
    switch (status.type) {
      case 'uploading':
        return 'uploading';
      case 'saved':
        return 'ready';
      case 'incomplete':
        return 'incomplete';
      case 'pending':
        return 'pending';
      default:
        return 'empty';
    }
  };

  const handleRemove = () => {
    onRemove(index);
    setShowDeleteDialog(false);
  };

  return (
    <Card className={cn('transition-colors')}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Resource Icon */}
          <div className="mt-1 flex-shrink-0">
            {resource.type === 'EXTERNAL' ? (
              <ExternalLink size={16} className="text-muted-foreground" />
            ) : (
              <File size={16} className="text-muted-foreground" />
            )}
          </div>

          {/* Resource Details */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-sm">{resource.title}</p>

                {/* Resource URL/Info */}
                {resource.type === 'EXTERNAL' && resource.externalUrl && (
                  <p className="mt-1 truncate text-muted-foreground text-xs">
                    {resource.externalUrl}
                  </p>
                )}

                {resource.type === 'INTERNAL' && resource.asset && (
                  <p className="mt-1 truncate text-muted-foreground text-xs">
                    {resource.asset.fileName}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge status={getStatusType()} className="text-xs" />

                {/* Action Buttons */}
                {status.canRemove && (
                  <AlertDialog
                    open={showDeleteDialog}
                    onOpenChange={setShowDeleteDialog}
                  >
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove Resource</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove "{resource.title}"?
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleRemove}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          Remove Resource
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
