import { useS3Upload } from '@/hooks/upload';
import {
  confirmAssetUpload,
  createExternalResource,
  createInternalResource,
  deleteLessonResource,
  generateResourceDownloadUrl,
  getLessonResources,
} from '@/services';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  type Resource,
  ResourceContentType,
  ResourceType,
} from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

/**
 * Hook to fetch resources for a lesson
 */
export const useLessonResources = (lessonId: string) => {
  return useQuery({
    queryKey: ['lesson', lessonId, 'resources'],
    queryFn: async () => {
      const response = await getLessonResources(lessonId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch lesson resources');
      }
      return response.data;
    },
    enabled: !!lessonId,
  });
};

/**
 * Hook to create an external resource (URL-based) with optimistic updates
 */
export const useCreateExternalResource = (lessonId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      resourceTitle: string;
      externalUrl: string;
    }) => {
      const response = await createExternalResource({
        lessonId,
        resourceTitle: data.resourceTitle,
        externalUrl: data.externalUrl,
      });

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create external resource');
      }

      return response.data;
    },
    onMutate: async (newResourceData) => {
      // Cancel any outgoing queries
      await queryClient.cancelQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });

      // Snapshot the previous resources
      const previousResources =
        queryClient.getQueryData<Resource[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Create a temporary resource
      const tempResource: Resource = {
        id: `temp-resource-${Date.now()}`,
        title: newResourceData.resourceTitle,
        resourceType: ResourceType.EXTERNAL,
        externalUrl: newResourceData.externalUrl,
      };

      // Update the cache optimistically
      queryClient.setQueryData<Resource[]>(
        ['lesson', lessonId, 'resources'],
        [...previousResources, tempResource]
      );

      // Return context for rollback
      return { previousResources, tempResourceId: tempResource.id };
    },
    onSuccess: (data, _variables, context) => {
      // Get the current cached resources
      const currentResources =
        queryClient.getQueryData<Resource[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Replace the temporary resource with the real one
      const updatedResources = currentResources.map((resource) =>
        resource.id === context.tempResourceId ? data : resource
      );

      // Update the cache with the server data
      queryClient.setQueryData<Resource[]>(
        ['lesson', lessonId, 'resources'],
        updatedResources
      );

      toast.success('External resource added successfully');
    },
    onError: (_error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['lesson', lessonId, 'resources'],
        context?.previousResources
      );
      toast.error('Failed to add external resource');
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });
    },
  });
};

/**
 * Hook to create an internal resource (file-based) with upload tracking
 * Uses the useS3Upload hook for advanced upload handling
 */
export const useCreateInternalResource = (lessonId: string) => {
  const queryClient = useQueryClient();
  const {
    uploadState,
    uploadToSignedUrl,
    reset: resetS3Upload,
  } = useS3Upload({
    autoHandleErrors: true,
  });

  const resetUpload = useCallback(() => {
    resetS3Upload();
  }, [resetS3Upload]);

  const mutation = useMutation({
    mutationFn: async ({
      resourceTitle,
      file,
    }: {
      resourceTitle: string;
      file: File;
    }) => {
      // Step 1: Create resource and get upload URL
      const initialResponse = await createInternalResource({
        lessonId,
        resourceTitle,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });

      if (!initialResponse.success || !initialResponse.data) {
        throw new Error(initialResponse.error || 'Failed to create resource');
      }

      const { assetId, uploadUrl } = initialResponse.data;

      // Step 2: Upload file to S3
      await uploadToSignedUrl(file, uploadUrl);

      await confirmAssetUpload(assetId);

      // Get updated resources to return a fully formed resource
      const updatedResourcesResponse = await getLessonResources(lessonId);
      if (!updatedResourcesResponse.success || !updatedResourcesResponse.data) {
        throw new Error('Failed to get updated resources');
      }

      // Find the newly created resource by asset ID
      const createdResource = updatedResourcesResponse.data.find(
        (resource) =>
          resource.resourceType === ResourceType.INTERNAL &&
          'assetId' in resource &&
          resource.assetId === assetId
      );

      if (!createdResource) {
        throw new Error('Failed to find newly created resource');
      }

      return createdResource;
    },
    onMutate: async ({ resourceTitle, file }) => {
      // Cancel any outgoing queries
      await queryClient.cancelQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });

      // Snapshot the previous resources
      const previousResources =
        queryClient.getQueryData<Resource[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Determine the content type based on MIME type
      let contentType = ResourceContentType.OTHER;
      if (file.type.startsWith('image/')) {
        contentType = ResourceContentType.IMAGE;
      } else if (file.type.startsWith('video/')) {
        contentType = ResourceContentType.VIDEO;
      } else if (file.type.startsWith('audio/')) {
        contentType = ResourceContentType.AUDIO;
      } else if (
        file.type === 'application/pdf' ||
        file.type.includes('document') ||
        file.type.includes('text/')
      ) {
        contentType = ResourceContentType.DOCUMENT;
      } else if (
        file.type.includes('zip') ||
        file.type.includes('compressed') ||
        file.type.includes('archive')
      ) {
        contentType = ResourceContentType.ARCHIVE;
      }

      // Create a temporary resource with upload pending state
      const tempResource: Resource & { uploadPending?: boolean } = {
        id: `temp-resource-${Date.now()}`,
        title: resourceTitle,
        resourceType: ResourceType.INTERNAL,
        assetId: 'temp-asset-id',
        contentType,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        uploadPending: true,
      };

      // Update the cache optimistically
      queryClient.setQueryData<Resource[]>(
        ['lesson', lessonId, 'resources'],
        [...previousResources, tempResource]
      );

      // Return context for rollback
      return { previousResources, tempResourceId: tempResource.id };
    },
    onSuccess: (data, _variables, context) => {
      // Get the current cached resources
      const currentResources =
        queryClient.getQueryData<Resource[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Replace the temporary resource with the real one
      const updatedResources = currentResources.map((resource) =>
        resource.id === context.tempResourceId ? data : resource
      );

      // Update the cache with the server data
      queryClient.setQueryData<Resource[]>(
        ['lesson', lessonId, 'resources'],
        updatedResources
      );

      toast.success('Resource uploaded successfully');
    },
    onError: (_error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['lesson', lessonId, 'resources'],
        context?.previousResources
      );
      toast.error('Failed to upload resource');

      // Reset upload state
      resetUpload();
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });
    },
  });

  return {
    ...mutation,
    uploadState,
    resetUpload,
  };
};

/**
 * Hook for downloading resources
 *
 * Features:
 * - Direct file download (no new tab)
 * - Per-resource loading states
 * - Error handling with user feedback
 * - Optimized for minimal re-renders
 */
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

/**
 * Hook to delete a resource with optimistic updates
 */
export const useDeleteLessonResource = (lessonId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (resourceId: string) => {
      const response = await deleteLessonResource(resourceId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete resource');
      }
      return resourceId;
    },
    onMutate: async (resourceId) => {
      // Cancel any outgoing queries
      await queryClient.cancelQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });

      // Snapshot the previous resources
      const previousResources =
        queryClient.getQueryData<Resource[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Optimistically remove the resource
      const updatedResources = previousResources.filter(
        (resource) => resource.id !== resourceId
      );

      // Update the cache optimistically
      queryClient.setQueryData<Resource[]>(
        ['lesson', lessonId, 'resources'],
        updatedResources
      );

      // Return context for rollback
      return { previousResources, resourceId };
    },
    onSuccess: () => {
      toast.success('Resource deleted successfully');
    },
    onError: (_error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['lesson', lessonId, 'resources'],
        context?.previousResources
      );
      toast.error('Failed to delete resource');
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });
    },
  });
};
