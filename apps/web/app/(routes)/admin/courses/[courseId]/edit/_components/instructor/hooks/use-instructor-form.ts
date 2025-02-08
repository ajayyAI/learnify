import { toast } from '@learnify/design-system/components/ui/sonner';
import type {
  InstructorSearchResult,
  UpdateInstructor,
} from '@learnify/types';
import { useCallback, useEffect } from 'react';
import { useInstructorStore } from '../store/instructor-store';
import { useInstructorSearch } from './use-instructor-search';

interface UseInstructorFormReturn {
  instructors: UpdateInstructor[];
  profiles: Record<string, InstructorSearchResult>;
  loading: Record<string, boolean | undefined>;
  error: Record<string, string | null>;
  searchResults: InstructorSearchResult[];
  searchLoading: boolean;
  searchError: string | null;
  setSearchQuery: (query: string) => void;
  handleInstructorSelect: (instructorId: string) => void;
  handleRemoveInstructor: (instructorId: string) => Promise<void>;
}

export function useInstructorForm(
  courseId: string,
  initialInstructors?: UpdateInstructor[]
): UseInstructorFormReturn {
  const {
    instructors,
    profiles,
    loading,
    error,
    addInstructor,
    removeInstructor,
    setInstructors,
    saveInstructors,
  } = useInstructorStore();
  const {
    instructors: searchResults,
    loading: searchLoading,
    error: searchError,
    setSearchQuery,
  } = useInstructorSearch();

  useEffect(() => {
    if (initialInstructors?.length) {
      setInstructors(initialInstructors);
    }
  }, [initialInstructors, setInstructors]);

  const handleInstructorSelect = useCallback(
    (instructorId: string) => {
      const existingInstructor = instructors.find(
        (inst) => inst.instructorId === instructorId
      );
      if (existingInstructor) {
        toast('This instructor is already added to the course');
        return;
      }
      // Add the instructor (only the ID is needed)
      addInstructor({ instructorId });
      // Immediately persist the change.
      saveInstructors(courseId);
    },
    [instructors, addInstructor, saveInstructors, courseId]
  );

  const handleRemoveInstructor = useCallback(
    async (instructorId: string) => {
      removeInstructor(instructorId);
      await saveInstructors(courseId);
    },
    [removeInstructor, saveInstructors, courseId]
  );

  return {
    instructors,
    profiles,
    loading,
    error,
    searchResults,
    searchLoading,
    searchError,
    setSearchQuery,
    handleInstructorSelect,
    handleRemoveInstructor,
  };
}
