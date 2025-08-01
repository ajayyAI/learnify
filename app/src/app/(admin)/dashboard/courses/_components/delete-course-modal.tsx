'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { Button } from '@/components/ui/button';
import { COURSE_KEYS } from '@/constants/queries';
import { useDeleteCourse } from '@/hooks/course';
import type { Course } from '@/types';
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
    <>
      <Button variant="ghost" size="icon" id={id} onClick={() => setOpen(true)}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete Course"
        description={`Are you sure you want to delete the course "${course.title}"?`}
        icon={<Trash2 className="h-4 w-4" />}
        confirmLabel="Delete Course"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        loading={isDeleting}
      />
    </>
  );
};
