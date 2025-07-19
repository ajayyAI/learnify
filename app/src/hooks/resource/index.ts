import { toast } from '@/components/ui/sonner';
import { generateResourceDownloadUrl } from '@/services';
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
        // Force download by creating a direct blob download
        fetch(data.downloadUrl)
          .then((response) => response.blob())
          .then((blob) => {
            // Create a blob with the correct MIME type
            const file = new Blob([blob], { type: data.mimeType });

            // Create a download link
            const downloadUrl = URL.createObjectURL(file);
            const link = document.createElement('a');

            // Set download attributes to force download
            link.href = downloadUrl;
            link.setAttribute('download', data.fileName);
            link.setAttribute('target', '_blank');
            link.style.display = 'none';

            // Append to body, click and remove
            document.body.appendChild(link);
            link.click();

            // Clean up
            setTimeout(() => {
              URL.revokeObjectURL(downloadUrl);
              document.body.removeChild(link);
              setResourceLoading(resourceId, false);
            }, 100);
          })
          .catch((_error) => {
            // Fallback method if fetch fails
            const link = document.createElement('a');
            link.href = data.downloadUrl;
            link.setAttribute('download', data.fileName);
            link.setAttribute('target', '_blank');
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();

            setTimeout(() => {
              document.body.removeChild(link);
              setResourceLoading(resourceId, false);
            }, 100);
          });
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
