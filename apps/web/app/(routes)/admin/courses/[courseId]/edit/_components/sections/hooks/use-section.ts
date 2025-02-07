'use client';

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
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  // Load sections when courseId changes.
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

  // Add a new section.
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
      // Auto-expand the new section.
      const newId = response.data?.id;
      if (newId) {
        setExpandedSections((prev) => [...prev, newId]);
      }
      return newId;
    }
    toast.error('Error adding section');
    return null;
    // (Note: setIsPending(false) will run in the finally block below.)
  }, [courseId]);

  // Update an existing section.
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

  // Delete a section.
  const deleteSectionById = useCallback(
    async (sectionId: string) => {
      setIsPending(true);
      const response = await deleteSection(courseId, sectionId);
      if (response === null) {
        setSections((prev) => prev.filter((sec) => sec.id !== sectionId));
        setExpandedSections((prev) => prev.filter((id) => id !== sectionId));
      } else if (response.success) {
        // (This branch is unlikely.)
        toast.error('Error deleting section');
      } else {
        const errorMessage =
          response.error?.message || 'Error deleting section';
        toast.error(errorMessage);
      }
      setIsPending(false);
    },
    [courseId]
  );

  // Reorder sections.
  const reorderSectionByIndex = useCallback(
    async (sourceIndex: number, destinationIndex: number) => {
      if (!sections?.length || sourceIndex === destinationIndex) return;

      const originalSections = [...sections];
      const updatedSections = [...sections];
      const [movedSection] = updatedSections.splice(sourceIndex, 1);
      updatedSections.splice(destinationIndex, 0, movedSection);

      // Optimistically update the UI.
      setSections(updatedSections);

      try {
        setIsPending(true);

        // Determine the target section from the original ordering.
        const targetSection = originalSections[destinationIndex];
        if (!movedSection || !targetSection) {
          throw new Error('Invalid section selection for reordering.');
        }

        const reorderData: ReorderSectionData = {
          sourceSectionId: movedSection.id,
          targetSectionId: targetSection.id,
          position: destinationIndex > sourceIndex ? 'after' : 'before',
        };

        const response = await reorderSection(courseId, reorderData);
        if (!response?.success) {
          throw new Error(response?.error?.message || 'Reorder failed.');
        }
        toast.success('Sections reordered successfully.');
      } catch (_err) {
        // Revert the optimistic update on error.
        setSections(originalSections);
        toast.error('Error reordering sections.');
      } finally {
        setIsPending(false);
      }
    },
    [sections, courseId]
  );

  // Toggle section expansion.
  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  }, []);

  return {
    sections,
    isLoading,
    isPending,
    loadSections,
    addSection,
    updateSection: updateSectionById,
    deleteSection: deleteSectionById,
    reorderSection: reorderSectionByIndex,
    expandedSections,
    toggleSection,
    setSections,
  };
}
