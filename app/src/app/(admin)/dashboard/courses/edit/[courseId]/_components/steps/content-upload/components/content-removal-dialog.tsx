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
import { useContentRemovalImpact } from '@/hooks/course-form/lesson-content';
import { AlertTriangle, Loader2, TrendingUp, Users } from 'lucide-react';

interface ContentRemovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  onConfirm: () => void;
  isRemoving: boolean;
}

export function ContentRemovalDialog({
  open,
  onOpenChange,
  courseId,
  lessonId,
  lessonTitle,
  onConfirm,
  isRemoving,
}: ContentRemovalDialogProps) {
  const {
    data: impact,
    isLoading,
    error,
  } = useContentRemovalImpact(courseId, lessonId);

  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Remove Video Content
          </AlertDialogTitle>
          <AlertDialogDescription>
            You are about to remove video content from "{lessonTitle}". This
            action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isLoading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground text-sm">
              Analyzing impact...
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3">
            <p className="text-destructive text-sm">
              Failed to analyze impact. Please try again.
            </p>
          </div>
        )}

        {impact && (
          <div className="space-y-4">
            {/* Student Impact */}
            {(impact.studentImpact.enrollmentCount > 0 ||
              impact.studentImpact.progressCount > 0) && (
              <div className="rounded-md border bg-muted p-3">
                <h4 className="mb-2 font-medium text-sm">Student Impact</h4>
                <div className="space-y-2">
                  {impact.studentImpact.enrollmentCount > 0 && (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Users className="h-4 w-4" />
                      <span>
                        {impact.studentImpact.enrollmentCount} enrolled student
                        {impact.studentImpact.enrollmentCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                  )}
                  {impact.studentImpact.progressCount > 0 && (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <TrendingUp className="h-4 w-4" />
                      <span>
                        {impact.studentImpact.progressCount} student
                        {impact.studentImpact.progressCount !== 1 ? 's' : ''}{' '}
                        with progress
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Warnings */}
            {impact.warnings.length > 0 && (
              <div className="rounded-md border bg-muted p-3">
                <h4 className="mb-2 font-medium text-sm">Important Notes</h4>
                <ul className="space-y-1">
                  {impact.warnings.map((warning, index) => (
                    <li key={index} className="text-muted-foreground text-sm">
                      • {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isRemoving || isLoading || !!error || !impact?.canRemove}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isRemoving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Removing...
              </>
            ) : (
              'Remove Video'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
