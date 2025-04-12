import { useS3Upload } from '@/hooks/upload';
import {
  type ResourceResponse,
  confirmAssetUpload,
  createExternalResource,
  createInternalResource,
  deleteLessonResource,
  getLessonResources,
} from '@/services/lesson-resource-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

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
        queryClient.getQueryData<ResourceResponse[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Create a temporary resource
      const tempResource: ResourceResponse = {
        id: `temp-resource-${Date.now()}`,
        title: newResourceData.resourceTitle,
        type: 'DOCUMENT',
        assetId: null,
        resourceType: 'EXTERNAL',
        externalUrl: newResourceData.externalUrl,
      };

      // Update the cache optimistically
      queryClient.setQueryData<ResourceResponse[]>(
        ['lesson', lessonId, 'resources'],
        [...previousResources, tempResource]
      );

      // Return context for rollback
      return { previousResources, tempResourceId: tempResource.id };
    },
    onSuccess: (data, _variables, context) => {
      // Get the current cached resources
      const currentResources =
        queryClient.getQueryData<ResourceResponse[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Replace the temporary resource with the real one
      const updatedResources = currentResources.map((resource) =>
        resource.id === context.tempResourceId ? data : resource
      );

      // Update the cache with the server data
      queryClient.setQueryData<ResourceResponse[]>(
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

  // Memoize the resetUpload function to prevent it from changing on every render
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
      // Step 1: Create the resource and get the upload URL
      const createResponse = await createInternalResource({
        lessonId,
        resourceTitle,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });

      if (!createResponse.success || !createResponse.data) {
        throw new Error(
          createResponse.error || 'Failed to create internal resource'
        );
      }

      const { assetId, resourceId, uploadUrl } = createResponse.data;

      // Step 2: Upload the file to the pre-signed URL using our S3 upload hook
      await uploadToSignedUrl(file, uploadUrl);

      // Step 3: Confirm the upload with the backend
      const confirmResponse = await confirmAssetUpload(assetId);
      if (!confirmResponse.success) {
        throw new Error('Failed to confirm upload');
      }

      // Return complete resource data
      return {
        id: resourceId,
        title: resourceTitle,
        type: 'DOCUMENT',
        assetId,
        resourceType: 'INTERNAL',
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      } as ResourceResponse;
    },
    onMutate: async ({ resourceTitle, file }) => {
      // Reset upload state
      resetUpload();

      // Cancel any outgoing queries
      await queryClient.cancelQueries({
        queryKey: ['lesson', lessonId, 'resources'],
      });

      // Snapshot the previous resources
      const previousResources =
        queryClient.getQueryData<ResourceResponse[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Create a temporary resource with upload pending state
      const tempResource: ResourceResponse & { uploadPending?: boolean } = {
        id: `temp-resource-${Date.now()}`,
        title: resourceTitle,
        type: 'DOCUMENT',
        assetId: null,
        resourceType: 'INTERNAL',
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        uploadPending: true,
      };

      // Update the cache optimistically
      queryClient.setQueryData<ResourceResponse[]>(
        ['lesson', lessonId, 'resources'],
        [...previousResources, tempResource]
      );

      // Return context for rollback
      return { previousResources, tempResourceId: tempResource.id };
    },
    onSuccess: (data, _variables, context) => {
      // Get the current cached resources
      const currentResources =
        queryClient.getQueryData<ResourceResponse[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Replace the temporary resource with the real one
      const updatedResources = currentResources.map((resource) =>
        resource.id === context.tempResourceId ? data : resource
      );

      // Update the cache with the server data
      queryClient.setQueryData<ResourceResponse[]>(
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
        queryClient.getQueryData<ResourceResponse[]>([
          'lesson',
          lessonId,
          'resources',
        ]) || [];

      // Optimistically remove the resource
      const updatedResources = previousResources.filter(
        (resource) => resource.id !== resourceId
      );

      // Update the cache optimistically
      queryClient.setQueryData<ResourceResponse[]>(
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
