'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import type { InstructorFormSchema } from '../types';
import { InstructorProfileForm } from './instructor-profile-form';

interface InstructorProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: InstructorFormSchema) => void;
  defaultValues?: InstructorFormSchema;
  loading?: boolean;
}

export function InstructorProfileModal({
  open,
  onClose,
  onSubmit,
  defaultValues,
  loading = false,
}: InstructorProfileModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Complete Instructor Profile</DialogTitle>
          <DialogDescription>
            Fill out the instructor profile details to help students learn more
            about the instructor.
          </DialogDescription>
        </DialogHeader>

        <InstructorProfileForm
          defaultValues={defaultValues}
          onSubmit={onSubmit}
          onCancel={onClose}
          loading={loading}
        />
      </DialogContent>
    </Dialog>
  );
}
