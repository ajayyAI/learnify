'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import type { TUser } from '@learnify/types';
import { InstructorForm } from './instructor-form';

interface InstructorModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    bio: string;
    expertise: string[];
    qualification: string;
    experience: number;
  }) => void;
  selectedUser?: TUser;
}

export function InstructorModal({
  open,
  onClose,
  onSubmit,
  selectedUser,
}: InstructorModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Complete Instructor Profile</DialogTitle>
          <DialogDescription>
            Please provide additional information to set up the instructor
            profile for {selectedUser?.name}.
          </DialogDescription>
        </DialogHeader>
        <InstructorForm
          defaultValues={selectedUser?.instructorProfile ?? undefined}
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
