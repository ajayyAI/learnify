'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { useCreateCourse } from '@/hooks/course';
import { Button } from '@learnify/design-system/components/ui/button';
import { FolderPlus } from 'lucide-react';
import { useState } from 'react';
import { CourseCreateForm } from './forms';

export const AddCourseModal = () => {
  const [open, setOpen] = useState(false);
  const { handleSubmit, isPending } = useCreateCourse({
    onSuccess: () => setOpen(false),
  });

  return (
    <GlassModal
      trigger={
        <Button>
          <FolderPlus className="mr-2 h-4 w-4" />
          Add Course
        </Button>
      }
      title="Add Course"
      description="Create a new course for organizing courses."
      open={open}
      onOpenChange={setOpen}
    >
      <CourseCreateForm
        onSubmit={handleSubmit}
        isLoading={isPending}
        submitText="Create Course"
      />
    </GlassModal>
  );
};
