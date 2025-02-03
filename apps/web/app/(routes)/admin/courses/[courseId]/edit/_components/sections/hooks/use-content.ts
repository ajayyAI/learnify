'use client';

import { http } from '@/lib/http/fetch-client';
import { useToast } from '@learnify/design-system/components/ui/use-toast';
import { type Content, ContentType, type Section } from '@learnify/types';
import { useCallback, useState } from 'react';

export function useContent(
  courseId: string,
  sections: Section[],
  updateSection: (sectionId: string, updates: Partial<Section>) => Promise<void>
) {
  const [expandedContents, setExpandedContents] = useState<string[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { toast } = useToast();

  const toggleContent = useCallback((contentId: string) => {
    setExpandedContents((prev) =>
      prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId]
    );
  }, []);

  const addContent = useCallback(
    async (sectionId: string) => {
      try {
        setIsPending(true);
        const section = sections.find((s) => s.id === sectionId);
        if (!section) throw new Error('Section not found');

        const response = await http.post<Content>(
          `/api/v1/courses/${courseId}/sections/${sectionId}/contents`,
          {
            title: 'New Lecture',
            description: '',
            type: ContentType.VIDEO,
          }
        );

        const updatedContents = [...(section.contents || []), response];
        await updateSection(sectionId, { contents: updatedContents });
        setExpandedContents((prev) => [...prev, response.id]);

        toast({
          title: 'Content added',
          description: 'New lecture has been created successfully.',
        });
      } catch (err) {
        setError(err as Error);
        toast({
          title: 'Error adding content',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, sections, updateSection, toast]
  );

  const updateContent = useCallback(
    async (
      sectionId: string,
      contentId: string,
      updates: {
        title?: string;
        description?: string | null;
      }
    ) => {
      try {
        setIsPending(true);
        const section = sections.find((s) => s.id === sectionId);
        if (!section) throw new Error('Section not found');

        const response = await http.patch<Content>(
          `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`,
          updates
        );

        const updatedContents =
          section.contents?.map((content) =>
            content.id === contentId ? { ...content, ...response } : content
          ) || [];

        await updateSection(sectionId, { contents: updatedContents });

        toast({
          title: 'Content updated',
          description: 'Lecture has been updated successfully.',
        });
      } catch (err) {
        setError(err as Error);
        toast({
          title: 'Error updating content',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, sections, updateSection, toast]
  );

  const deleteContent = useCallback(
    async (sectionId: string, contentId: string) => {
      try {
        setIsPending(true);
        const section = sections.find((s) => s.id === sectionId);
        if (!section) throw new Error('Section not found');

        await http.delete(
          `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`
        );

        const updatedContents =
          section.contents?.filter((content) => content.id !== contentId) || [];

        await updateSection(sectionId, { contents: updatedContents });
        setExpandedContents((prev) => prev.filter((id) => id !== contentId));

        toast({
          title: 'Content deleted',
          description: 'Lecture has been deleted successfully.',
        });
      } catch (err) {
        setError(err as Error);
        toast({
          title: 'Error deleting content',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, sections, updateSection, toast]
  );

  const reorderContent = useCallback(
    async (
      sectionId: string,
      sourceIndex: number,
      destinationIndex: number
    ) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section?.contents) return;

      const updatedContents = [...section.contents];
      const [removed] = updatedContents.splice(sourceIndex, 1);
      updatedContents.splice(destinationIndex, 0, removed);

      // Optimistically update the UI
      await updateSection(sectionId, { contents: updatedContents });

      try {
        setIsPending(true);
        const targetContent =
          updatedContents[
            destinationIndex > sourceIndex
              ? destinationIndex
              : destinationIndex - 1
          ];

        await http.patch(
          `/api/v1/courses/${courseId}/sections/${sectionId}/contents/reorder`,
          {
            sourceContentId: removed.id,
            targetContentId: targetContent.id,
            position: destinationIndex > sourceIndex ? 'after' : 'before',
          }
        );

        toast({
          title: 'Content reordered',
          description: 'Lecture order has been updated successfully.',
        });
      } catch (err) {
        // Revert optimistic update on error
        if (section.contents) {
          await updateSection(sectionId, { contents: section.contents });
        }
        setError(err as Error);
        toast({
          title: 'Error reordering content',
          description: (err as Error).message,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
    },
    [courseId, sections, updateSection, toast]
  );

  return {
    expandedContents,
    isPending,
    error,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
    reorderContent,
  };
}
