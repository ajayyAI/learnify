import { useDebounce } from '@/hooks/use-debounce';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Instructor, InstructorSearchResult } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';
import { useInstructorStore } from '../store/instructor-store';
import { useInstructorSearch } from './use-instructor-search';

interface UseInstructorFormReturn {
  instructors: Instructor[];
  profiles: Record<string, InstructorSearchResult>;
  loading: Record<string, boolean>;
  error: Record<string, string | null>;
  searchResults: InstructorSearchResult[];
  searchLoading: boolean;
  searchError: string | null;
  editingInstructor: string | null;
  setSearchQuery: (query: string) => void;
  handleInstructorSelect: (instructorId: string) => void;
  handleUpdateInstructor: (
    instructorId: string,
    updates: Partial<Instructor>
  ) => void;
  handleRemoveInstructor: (instructorId: string) => Promise<void>;
  setEditingInstructor: (instructorId: string | null) => void;
}

interface PendingUpdates {
  [key: string]: Partial<Instructor>;
}

export function useInstructorForm(
  courseId: string,
  initialInstructors?: Instructor[]
): UseInstructorFormReturn {
  const {
    instructors,
    profiles,
    loading,
    error,
    addInstructor,
    updateInstructor,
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

  const [editingInstructor, setEditingInstructor] = useState<string | null>(
    null
  );
  const [pendingUpdates, setPendingUpdates] = useState<PendingUpdates>({});

  // Debounce all pending updates together
  const debouncedUpdates = useDebounce(pendingUpdates, 1000, {
    leading: false,
    trailing: true,
  });

  // Effect to handle debounced updates in batch
  useEffect(() => {
    const hasUpdates = Object.keys(debouncedUpdates).length > 0;
    if (!hasUpdates) return;

    const applyUpdates = async () => {
      // Apply all pending updates to local state
      Object.entries(debouncedUpdates).forEach(([instructorId, updates]) => {
        updateInstructor(instructorId, updates);
      });

      // Save all changes at once
      await saveInstructors(courseId);

      // Clear pending updates after successful save
      setPendingUpdates({});
    };

    applyUpdates();
  }, [debouncedUpdates, updateInstructor, saveInstructors, courseId]);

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

      addInstructor({
        instructorId,
        bio: null,
        title: null,
        featured: false,
      });
    },
    [instructors, addInstructor]
  );

  const handleUpdateInstructor = useCallback(
    (instructorId: string, updates: Partial<Instructor>) => {
      // Update local state immediately for UI responsiveness
      updateInstructor(instructorId, updates);

      // Queue update with other pending updates
      setPendingUpdates((prev) => ({
        ...prev,
        [instructorId]: {
          ...(prev[instructorId] || {}),
          ...updates,
        },
      }));
    },
    [updateInstructor]
  );

  const handleRemoveInstructor = useCallback(
    async (instructorId: string) => {
      // Remove from pending updates if present
      setPendingUpdates((prev) => {
        const { [instructorId]: _, ...rest } = prev;
        return rest;
      });

      removeInstructor(instructorId);
      await saveInstructors(courseId);
    },
    [courseId, removeInstructor, saveInstructors]
  );

  return {
    instructors,
    profiles,
    loading,
    error,
    searchResults,
    searchLoading,
    searchError,
    editingInstructor,
    setSearchQuery,
    handleInstructorSelect,
    handleUpdateInstructor,
    handleRemoveInstructor,
    setEditingInstructor,
  };
}
