'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import type { InstructorProfileFormData } from '../types';
import { InstructorProfileForm } from './instructor-profile-form';

interface InstructorProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: InstructorProfileFormData) => Promise<void>;
  defaultValues?: Partial<InstructorProfileFormData>;
  loading?: boolean;
  userId: string;
}

export function InstructorProfileModal({
  open,
  onClose,
  onSubmit,
  defaultValues,
  loading = false,
  userId,
}: InstructorProfileModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Complete Instructor Profile</DialogTitle>
          <DialogDescription>
            Fill out the instructor profile details to help students learn more
            about you.
          </DialogDescription>
        </DialogHeader>

        <InstructorProfileForm
          defaultValues={defaultValues}
          onSubmit={onSubmit}
          onCancel={onClose}
          loading={loading}
          userId={userId}
        />
      </DialogContent>
    </Dialog>
  );
}
