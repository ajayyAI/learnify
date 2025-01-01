'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import type { Chapter } from '../types';
import { ChapterForm } from './chapter-form';

interface ChapterModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description?: string;
    isPreview: boolean;
  }) => void;
  moduleId: string;
  chapter?: Chapter;
}

export function ChapterModal({
  open,
  onClose,
  onSubmit,
  moduleId,
  chapter,
}: ChapterModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {chapter ? 'Edit Chapter' : 'Add New Chapter'}
          </DialogTitle>
          <DialogDescription>
            {chapter
              ? 'Update the content and settings of your existing chapter.'
              : 'Create a new chapter and configure its settings.'}
          </DialogDescription>
        </DialogHeader>
        <ChapterForm
          moduleId={moduleId}
          initialData={chapter}
          onSubmit={(data) => {
            onSubmit(data);
            onClose();
          }}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
