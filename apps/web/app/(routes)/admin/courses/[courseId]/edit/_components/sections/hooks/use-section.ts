import {
  createSection,
  deleteSection,
  getSections,
  reorderSection,
  updateSection,
} from '@/app/(server)/actions/course/sections';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type {
  CreateSectionData,
  ReorderSectionData,
  Section,
  UpdateSectionData,
} from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';

export function useSections(courseId: string) {
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPending, setIsPending] = useState<boolean>(false);

  // Load sections once when the courseId changes.
  const loadSections = useCallback(async () => {
    setIsLoading(true);
    const response = await getSections(courseId);
    if (response.success) {
      setSections(response.data || []);
    } else {
      toast('Error loading sections');
    }
    setIsLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  // Add a new section
  const addSection = useCallback(async () => {
    setIsPending(true);
    const newSectionData: CreateSectionData = {
      title: 'New Section',
      description: '',
    };
    const response = await createSection(courseId, newSectionData);
    if (response.success) {
      setSections((prev) =>
        [...prev, response.data].filter(
          (sec): sec is Section => sec !== undefined
        )
      );
    } else {
      toast.error('Error adding section');
    }
    setIsPending(false);
  }, [courseId]);

  // Update an existing section
  const updateSectionById = useCallback(
    async (sectionId: string, updates: UpdateSectionData) => {
      if (!Object.keys(updates).length) return;
      setIsPending(true);
      const response = await updateSection(courseId, sectionId, updates);
      if (response.success) {
        setSections((prev) =>
          prev
            .map((sec) => (sec.id === sectionId ? response.data : sec))
            .filter((sec): sec is Section => sec !== undefined)
        );
      } else {
        toast.error('Error updating section');
      }
      setIsPending(false);
    },
    [courseId]
  );

  // Delete a section
  const deleteSectionById = useCallback(
    async (sectionId: string) => {
      setIsPending(true);
      const response = await deleteSection(courseId, sectionId);
      if (response === null) {
        setSections((prev) => prev.filter((sec) => sec.id !== sectionId));
      } else if (response.success) {
        // Handle unexpected scenario where response is not null but doesn't have success
        toast.error('Error deleting section');
      } else {
        // Handle error when response indicates failure
        const errorMessage =
          response.error?.message || 'Error deleting section';
        toast.error(errorMessage);
      }
      setIsPending(false);
    },
    [courseId]
  );

  // Reorder sections
  const reorderSectionByIndex = useCallback(
    async (sourceIndex: number, destinationIndex: number) => {
      if (!sections?.length || sourceIndex === destinationIndex) return;

      const originalSections = [...sections];
      // Create a mutable copy for updating
      const updatedSections = [...sections];

      // Remove the moved section
      const [movedSection] = updatedSections.splice(sourceIndex, 1);

      // Determine the target section using the original order.
      // (This avoids issues with the updated array having already been modified.)
      const targetSection = originalSections[destinationIndex];

      // Insert the moved section at the destination.
      updatedSections.splice(destinationIndex, 0, movedSection);

      // Validate the target section.
      if (
        !movedSection ||
        !targetSection ||
        movedSection.id === targetSection.id
      ) {
        toast.error('Error reordering sections – invalid target.');
        return;
      }

      // Optimistically update the UI.
      setSections(updatedSections);

      try {
        setIsPending(true);

        const reorderData = {
          sourceSectionId: movedSection.id,
          targetSectionId: targetSection.id,
          position: destinationIndex > sourceIndex ? 'after' : 'before',
        } as ReorderSectionData;

        const response = await reorderSection(courseId, reorderData);

        if (response?.success) {
          toast.success('Sections reordered successfully.');
        } else {
          throw new Error(response.error?.message || 'Reorder failed.');
        }
        // biome-ignore  lint/suspicious/noExplicitAny: <explanation>
      } catch (err: any) {
        // Revert to the original order on error.
        setSections(originalSections);
        toast.error(err.message || 'Error reordering sections.');
      } finally {
        setIsPending(false);
      }
    },
    [sections, courseId]
  );

  return {
    sections,
    isLoading,
    isPending,
    loadSections,
    addSection,
    updateSection: updateSectionById,
    deleteSection: deleteSectionById,
    reorderSection: reorderSectionByIndex,
  };
}
