'use client';

import UserForm from '@/components/forms/user';
import type { UserFormValues } from '@/components/forms/user/schema';
import { GlassModal } from '@/components/global/glass-modal';
import { useUpdateUser } from '@/hooks/dashboard';
import { Button } from '@learnify/design-system/components/ui/button';
import type { User } from '@learnify/types';
import { UserCog } from 'lucide-react';
import { useState } from 'react';

type EditUserModalProps = {
  user: User;
  id?: string;
};

export const EditUserModal = ({ user, id }: EditUserModalProps) => {
  const [open, setOpen] = useState(false);
  const updateUserMutation = useUpdateUser({
    onSuccess: () => setOpen(false),
  });

  const handleSubmit = (data: UserFormValues) => {
    // Create a filtered copy of the data without modifying the original
    const submissionData = Object.entries(data).reduce<Record<string, unknown>>(
      (acc, [key, value]) => {
        // Skip the role field for admin users
        if (key === 'role' && user.role === 'ADMIN') {
          return acc;
        }
        acc[key] = value;
        return acc;
      },
      {}
    );

    updateUserMutation.mutate({
      userId: user.id,
      data: submissionData as unknown as Partial<User>,
    });
  };

  return (
    <GlassModal
      trigger={
        <Button variant="ghost" size="icon" id={id}>
          <UserCog className="h-4 w-4" />
        </Button>
      }
      title="Edit User"
      description="Update user details and permissions."
      open={open}
      onOpenChange={setOpen}
      className="max-h-[90vh] max-w-md overflow-y-auto"
    >
      <UserForm
        initialData={user}
        onSubmit={handleSubmit}
        isLoading={updateUserMutation.isPending}
        submitText="Update User"
      />
    </GlassModal>
  );
};

export default EditUserModal;
