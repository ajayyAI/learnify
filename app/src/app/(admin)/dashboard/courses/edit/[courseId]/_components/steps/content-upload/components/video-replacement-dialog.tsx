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
} from '@/components/ui/alert-dialog';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface VideoReplacementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonTitle: string;
  fileName: string;
  onConfirm: () => void;
  isReplacing: boolean;
}

export function VideoReplacementDialog({
  open,
  onOpenChange,
  lessonTitle,
  fileName,
  onConfirm,
  isReplacing,
}: VideoReplacementDialogProps) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-blue-600" />
            Replace Video Content
          </AlertDialogTitle>
          <AlertDialogDescription>
            You are about to replace the video content for "{lessonTitle}" with
            "{fileName}".
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-md border bg-muted p-3">
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">Important Notes</span>
          </div>
          <ul className="space-y-1 text-muted-foreground text-sm">
            <li>• The current video will be permanently deleted</li>
            <li>• Students will see the new video once processing completes</li>
            <li>• Video processing may take a few minutes</li>
          </ul>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isReplacing}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isReplacing}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isReplacing ? 'Replacing...' : 'Replace Video'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
