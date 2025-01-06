'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import { cn } from '@learnify/design-system/lib/utils';
import type { TUser } from '@learnify/types';
import { InstructorForm, type InstructorFormValues } from './instructor-form';

interface InstructorModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: InstructorFormValues) => void;
  selectedUser?: TUser;
  loading?: boolean;
  className?: string;
}

export function InstructorModal({
  open,
  onClose,
  onSubmit,
  selectedUser,
  loading = false,
  className,
}: InstructorModalProps) {
  const defaultValues = selectedUser
    ? {
        fullName: selectedUser.name || '',
        headline: selectedUser.instructorProfile?.headline || '',
        biography: selectedUser.instructorProfile?.biography || '',
        yearsOfExperience:
          selectedUser.instructorProfile?.yearsOfExperience || 0,
        qualification: selectedUser.instructorProfile?.qualification || '',
      }
    : undefined;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className={cn(
          'max-h-[90vh] overflow-y-auto sm:max-w-[600px]',
          className
        )}
      >
        <DialogHeader className="space-y-1">
          <DialogTitle>Complete Instructor Profile</DialogTitle>
          <DialogDescription>
            {selectedUser?.name
              ? `Set up instructor profile for ${selectedUser.name}`
              : 'Set up instructor profile'}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <InstructorForm
            defaultValues={defaultValues}
            onSubmit={onSubmit}
            onCancel={onClose}
            isLoading={loading}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
