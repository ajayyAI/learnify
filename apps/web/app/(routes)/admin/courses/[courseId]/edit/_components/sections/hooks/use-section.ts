'use client';

import { http } from '@/lib/http/fetch-client';
import { useToast } from '@learnify/design-system/components/ui/use-toast';
import type { ApiResponse, Section, SectionUpdate } from '@learnify/types';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useSection(courseId: string) {
  const [sections, setSections] = useState<Section[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { toast } = useToast();

  // Keep track of pending updates to prevent duplicate calls
  const pendingUpdatesRef = useRef<Record<string, AbortController>>({});

  // Cleanup function for pending updates
  const cleanupPendingUpdate = useCallback((sectionId: string) => {
    if (pendingUpdatesRef.current[sectionId]) {
      pendingUpdatesRef.current[sectionId].abort();
      delete pendingUpdatesRef.current[sectionId];
    }
  }, []);

  // Cleanup all pending updates
  useEffect(() => {
    return () => {
      Object.values(pendingUpdatesRef.current).forEach((controller) => {
        controller.abort();
      });
    };
  }, []);

  const loadSections = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await http.get<ApiResponse<Section[]>>(
        `/api/v1/courses/${courseId}/sections`
      );
      setSections(response.data || []);
    } catch (err) {
      setError(err as Error);
      toast({
        title: 'Error loading sections',
        description: (err as Error).message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [courseId, toast]);

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  }, []);

  const addSection = useCallback(async () => {
    try {
      setIsPending(true);
      const response = await http.post<ApiResponse<Section>>(
        `/api/v1/courses/${courseId}/sections`,
        {
          title: 'New Section',
          description: '',
        }
      );

      const data = response?.data as Section;

      setSections((prev) => [...prev, data]);
      setExpandedSections((prev) => [...prev, data.id]);

      toast({
        title: 'Section added',
        description: 'New section has been created successfully.',
      });
    } catch (err) {
      toast({
        title: 'Error adding section',
        description: (err as Error).message,
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  }, [courseId, toast]);

  const updateSection = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async (sectionId: string, updates: SectionUpdate) => {
      // Skip empty updates
      if (!Object.keys(updates).length) return;

      // Validate updates
      if (updates.title !== undefined && !updates.title.trim()) {
        return;
      }

      // Cancel any pending updates for this section
      cleanupPendingUpdate(sectionId);

      // Create new abort controller for this update
      const abortController = new AbortController();
      pendingUpdatesRef.current[sectionId] = abortController;

      const originalSection = sections.find((s) => s.id === sectionId);
      if (!originalSection) return;

      try {
        setIsPending(true);

        // Optimistically update the UI
        setSections((prev) =>
          prev.map((section) =>
            section.id === sectionId ? { ...section, ...updates } : section
          )
        );

        const response = await http.patch<ApiResponse<Section>>(
          `/api/v1/courses/${courseId}/sections/${sectionId}`,
          updates,
          { signal: abortController.signal }
        );

        // Update with server response
        setSections((prev) =>
          prev.map((section) =>
            section.id === sectionId
              ? { ...section, ...response.data }
              : section
          )
        );

        // Only show toast for non-debounced operations
        if (!('title' in updates || 'description' in updates)) {
          toast({
            title: 'Section updated',
            description: 'Section has been updated successfully.',
          });
        }
      } catch (err) {
        // Don't handle aborted requests
        if ((err as Error).name === 'AbortError') return;

        // Revert optimistic update on error
        setSections((prev) =>
          prev.map((section) =>
            section.id === sectionId ? originalSection : section
          )
        );

        toast({
          title: 'Error updating section',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        cleanupPendingUpdate(sectionId);
        setIsPending(false);
      }
    },
    [courseId, sections, toast, cleanupPendingUpdate]
  );

  const deleteSection = useCallback(
    async (sectionId: string) => {
      try {
        setIsPending(true);
        await http.delete(`/api/v1/courses/${courseId}/sections/${sectionId}`);

        setSections((prev) =>
          prev.filter((section) => section.id !== sectionId)
        );
        setExpandedSections((prev) => prev.filter((id) => id !== sectionId));

        toast({
          title: 'Section deleted',
          description: 'Section has been deleted successfully.',
        });
      } catch (err) {
        toast({
          title: 'Error deleting section',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, toast]
  );

  const reorderSection = useCallback(
    async (sourceIndex: number, destinationIndex: number) => {
      if (!sections?.length) return;

      const updatedSections = [...sections];
      const [movedSection] = updatedSections.splice(sourceIndex, 1);

      // Store the target section before modifying the array
      let targetSection: Section | undefined;

      if (destinationIndex > sourceIndex) {
        // Moving down - target is the section that was before the new position
        targetSection = sections[destinationIndex];
      } else {
        // Moving up - target is the section at the new position
        targetSection = sections[destinationIndex];
      }

      // Insert the moved section at the destination
      updatedSections.splice(destinationIndex, 0, movedSection);

      if (
        !movedSection ||
        !targetSection ||
        movedSection.id === targetSection.id
      ) {
        toast({
          title: 'Error reordering sections',
          description: 'Could not reorder sections - invalid target',
          variant: 'destructive',
        });
        return;
      }

      // Optimistically update the UI
      setSections(updatedSections);

      try {
        setIsPending(true);
        await http.patch<ApiResponse<void>>(
          `/api/v1/courses/${courseId}/sections/reorder`,
          {
            sourceSectionId: movedSection.id,
            targetSectionId: targetSection.id,
            position: destinationIndex > sourceIndex ? 'after' : 'before',
          }
        );

        toast({
          title: 'Sections reordered',
          description: 'Section order has been updated successfully.',
        });
      } catch (err) {
        // Revert optimistic update on error
        setSections(sections);
        toast({
          title: 'Error reordering sections',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, sections, toast]
  );

  return {
    sections,
    expandedSections,
    isPending,
    isLoading,
    error,
    loadSections,
    toggleSection,
    addSection,
    updateSection,
    deleteSection,
    reorderSection,
  };
}
