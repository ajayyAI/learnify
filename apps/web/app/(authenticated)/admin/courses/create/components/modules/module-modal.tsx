'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import type { Module } from '../types';
import { ModuleForm } from './module-form';

interface ModuleModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description?: string }) => void;
  module?: Module;
}

export function ModuleModal({
  open,
  onClose,
  onSubmit,
  module,
}: ModuleModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{module ? 'Edit Module' : 'Add New Module'}</DialogTitle>
          <DialogDescription>
            {module
              ? 'Update the details of your existing module.'
              : 'Add a new module to organize your course content.'}
          </DialogDescription>
        </DialogHeader>
        <ModuleForm
          module={module}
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
