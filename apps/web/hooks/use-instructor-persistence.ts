'use client';

import type { InstructorFormValues } from '@/app/(authenticated)/admin/courses/create/components/instructor/instructor-modal';
import { useFormPersistence } from './use-form-persistence';

export type InstructorProfile = InstructorFormValues & {
  id: string;
  image?: string;
  name: string;
  email: string;
};

export function useInstructorPersistence(formKey: string) {
  const [persistedData, setPersistedData, clearPersistedData] =
    useFormPersistence<{
      instructor: InstructorProfile | null;
    }>(`${formKey}-instructor`, { instructor: null });

  const setInstructorData = (data: InstructorProfile | null) => {
    setPersistedData({ instructor: data });
  };

  const clearInstructorData = () => {
    clearPersistedData();
  };

  return {
    instructorData: persistedData.instructor,
    setInstructorData,
    clearInstructorData,
  };
}
