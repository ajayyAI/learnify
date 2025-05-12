'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { COURSE_KEYS } from '@/constants/queries';
import { useDeleteCourse } from '@/hooks/course';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Course } from '@learnify/types';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

type DeleteCourseModalProps = {
  course: Course;
  id: string;
};

export const DeleteCourseModal = ({
  course,
  id,
}: Readonly<DeleteCourseModalProps>) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { deleteCourse, isDeleting } = useDeleteCourse({
    onSuccess: () => {
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: COURSE_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: COURSE_KEYS.admin.lists() });
    },
  });

  const handleDelete = () => {
    deleteCourse(course.id);
  };

  return (
    <GlassModal
      trigger={
        <Button variant="ghost" size="icon" id={id}>
          <Trash2 className="h-4 w-4" style={{ color: 'var(--destructive)' }} />
        </Button>
      }
      title="Delete Course"
      description={`Are you sure you want to delete the course "${course.title}"?`}
      open={open}
      onOpenChange={setOpen}
    >
      <div className="mt-6 flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => setOpen(false)}
          disabled={isDeleting}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting...' : 'Delete Course'}
        </Button>
      </div>
    </GlassModal>
  );
};
