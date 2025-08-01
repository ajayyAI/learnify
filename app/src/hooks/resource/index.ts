import { toast } from '@/components/ui/sonner';
import { generateResourceDownloadUrl } from '@/services';
import { downloadFile } from '@/utils/download';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

export const useResourceDownload = () => {
  // Track loading state per resource ID
  const [loadingResourceIds, setLoadingResourceIds] = useState<Set<string>>(
    new Set()
  );

  // Helper to update loading state
  const setResourceLoading = useCallback(
    (resourceId: string, isLoading: boolean) => {
      setLoadingResourceIds((prev) => {
        const newSet = new Set(prev);
        if (isLoading) {
          newSet.add(resourceId);
        } else {
          newSet.delete(resourceId);
        }
        return newSet;
      });
    },
    []
  );

  // Main download mutation
  const mutation = useMutation({
    mutationFn: async (resourceId: string) => {
      setResourceLoading(resourceId, true);

      try {
        const response = await generateResourceDownloadUrl(resourceId);

        if (!response.success || !response.data) {
          throw new Error(response.error || 'Failed to generate download URL');
        }

        return response.data;
      } catch (error) {
        setResourceLoading(resourceId, false);
        throw error;
      }
    },
    onSuccess: (data, resourceId) => {
      try {
        // Use the unified download utility
        downloadFile(data.downloadUrl, data.fileName);
        setResourceLoading(resourceId, false);
        toast.success(`Downloaded ${data.fileName}`);
      } catch (_error) {
        setResourceLoading(resourceId, false);
        toast.error('Download failed. Please try again.');
      }
    },
    onError: (error, resourceId) => {
      setResourceLoading(resourceId, false);
      toast.error(
        `Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    },
  });

  // Check if a specific resource is currently loading
  const isResourceLoading = useCallback(
    (resourceId: string) => loadingResourceIds.has(resourceId),
    [loadingResourceIds]
  );

  // Public API
  return {
    downloadResource: mutation.mutate,
    isResourceLoading,
  };
};
