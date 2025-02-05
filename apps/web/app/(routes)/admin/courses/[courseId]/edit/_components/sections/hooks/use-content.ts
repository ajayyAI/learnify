'use client';

import {
  createContent,
  deleteContent as deleteContentAction,
  publishContent as publishContentAction,
  reorderContent as reorderContentAction,
  unpublishContent as unpublishContentAction,
  updateContent as updateContentAction,
} from '@/app/(server)/actions/course/content';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type {
  CreateContentData,
  ReorderContentData,
  UpdateContentData,
} from '@learnify/types/src';
import { ContentType } from '@learnify/types/src/course';
import { useCallback, useState } from 'react';

export function useContent() {
  const [expandedContents, setExpandedContents] = useState<string[]>([]);
  const [isPending, setIsPending] = useState<boolean>(false);

  // Toggle expansion for a content item.
  const toggleContent = useCallback((contentId: string) => {
    setExpandedContents((prev) =>
      prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId]
    );
  }, []);

  const addContent = useCallback(
    async (sectionId: string, data?: Partial<CreateContentData>) => {
      setIsPending(true);
      try {
        const newContentData: CreateContentData = {
          title: data?.title || 'New Lecture',
          type: data?.type || ContentType.VIDEO,
        };

        const response = await createContent(sectionId, newContentData);
        if (!response.success) {
          throw new Error(response.error?.message || 'Error adding content');
        }
        toast.success('New lecture added');
        return response.data;
      } catch (_err) {
        toast.error('Failed to add lecture');
        return null;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  const updateContent = useCallback(
    async (
      sectionId: string,
      contentId: string,
      updates: Partial<UpdateContentData>
    ) => {
      if (!Object.keys(updates).length) return null;
      setIsPending(true);
      try {
        const response = await updateContentAction(
          sectionId,
          contentId,
          updates
        );
        if (!response.success) {
          throw new Error(response.error?.message || 'Error updating content');
        }
        toast.success('Lecture updated');
        return response.data;
      } catch (_err) {
        toast.error('Failed to update lecture');
        return null;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  const deleteContent = useCallback(
    async (sectionId: string, contentId: string) => {
      setIsPending(true);
      try {
        const response = await deleteContentAction(sectionId, contentId);

        if (response === null) {
          setExpandedContents((prev) => prev.filter((id) => id !== contentId));
          toast.success('Lecture deleted');
        } else {
          const errorMessage =
            response.error?.message || 'Error deleting lecture';
          toast.error(errorMessage);
        }
        return true;
      } catch (_err) {
        toast.error('Failed to delete lecture');
        return false;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  const reorderContent = useCallback(
    async (sectionId: string, reorderData: ReorderContentData) => {
      setIsPending(true);
      try {
        const response = await reorderContentAction(sectionId, reorderData);
        if (!response.success) {
          throw new Error(
            response.error?.message || 'Failed to reorder content'
          );
        }
        toast.success('Lectures reordered');
        return true;
      } catch (_err) {
        toast.error('Failed to reorder lectures');
        return false;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  const publishContent = useCallback(
    async (sectionId: string, contentId: string) => {
      setIsPending(true);
      try {
        const response = await publishContentAction(sectionId, contentId);
        if (!response.success) {
          throw new Error(
            response.error?.message || 'Failed to publish content'
          );
        }
        toast.success('Lecture published');
        return true;
      } catch (_err) {
        toast.error('Failed to publish lecture');
        return false;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  const unpublishContent = useCallback(
    async (sectionId: string, contentId: string) => {
      setIsPending(true);
      try {
        const response = await unpublishContentAction(sectionId, contentId);
        if (!response.success) {
          throw new Error(
            response.error?.message || 'Failed to unpublish content'
          );
        }
        toast.success('Lecture unpublished');
        return true;
      } catch (_err) {
        toast.error('Failed to unpublish lecture');
        return false;
      } finally {
        setIsPending(false);
      }
    },
    []
  );

  return {
    expandedContents,
    isPending,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
    reorderContent,
    publishContent,
    unpublishContent,
  };
}
