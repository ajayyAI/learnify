'use client';

import { ProfileEditSchema } from '@/components/forms/profile/schema';
import { PROFILE_KEYS } from '@/constants/queries';
import {
  type CourseAssetUploadRequest,
  type CourseAssetUploadResponse,
  createProfileAvatar,
  getProfileDetails,
  updateProfileDetails,
} from '@/services';
import type { ProfileDetails } from '@/services';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

/**
 * Type for profile form data
 */
export type ProfileFormData = {
  name: string;
  headline?: string | null;
  bio?: string | null;
};

/**
 * Hook for uploading a profile avatar
 */
export const useProfileAvatarUpload = (options?: {
  onSuccess?: (data: CourseAssetUploadResponse) => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: PROFILE_KEYS.avatar(),
    mutationFn: async (data: CourseAssetUploadRequest) => {
      const response = await createProfileAvatar(data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to upload profile avatar');
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.detail() });
      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload profile avatar');
      options?.onError?.(
        error instanceof Error
          ? error
          : new Error('Failed to upload profile avatar')
      );
    },
  });
};

/**
 * Hook for managing profile form data and submission
 */
export const useProfile = () => {
  const [bioHTML, setBioHTML] = useState<string>('');
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch profile details
  const profileQuery = useQuery<ProfileDetails>({
    queryKey: PROFILE_KEYS.detail(),
    queryFn: async () => {
      const response = await getProfileDetails();
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch profile details');
      }
      return response.data;
    },
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    setValue,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(ProfileEditSchema),
    defaultValues: {
      name: '',
      headline: '',
      bio: '',
    },
  });

  // Update form values when profile data is loaded
  useEffect(() => {
    if (profileQuery.data) {
      reset({
        name: profileQuery.data.name || '',
        headline: profileQuery.data.headline || '',
        bio: profileQuery.data.bio || '',
      });

      if (profileQuery.data.bio) {
        setBioHTML(profileQuery.data.bio);
      }
    }
  }, [profileQuery.data, reset]);

  // Update form value when bioHTML changes
  useEffect(() => {
    setValue('bio', bioHTML, { shouldDirty: true });
  }, [bioHTML, setValue]);

  // Profile update mutation
  const updateProfileMutation = useMutation<
    ProfileDetails,
    Error,
    ProfileFormData
  >({
    mutationKey: PROFILE_KEYS.detail(),
    mutationFn: async (formData: ProfileFormData) => {
      const response = await updateProfileDetails({
        name: formData.name,
        headline: formData.headline,
        bio: formData.bio,
        ...(avatarId ? { avatarId } : {}),
      });

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update profile');
      }

      return response.data;
    },
    onSuccess: () => {
      toast.success('Profile updated successfully');
      queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.detail() });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Failed to update profile'
      );
    },
  });

  // Form submission handler
  const onSubmit = handleSubmit((data) => {
    // Validate that required fields aren't being emptied
    if (profileQuery.data?.name && (!data.name || data.name.trim() === '')) {
      toast.error('Name cannot be empty once set');
      return;
    }

    if (profileQuery.data?.headline && data.headline === null) {
      toast.error('Headline cannot be removed once set');
      return;
    }

    if (profileQuery.data?.bio && data.bio === null) {
      toast.error('Bio cannot be removed once set');
      return;
    }

    // Include the bio HTML content
    const formData = {
      ...data,
      bio: bioHTML,
    };

    updateProfileMutation.mutate(formData);
  });

  /**
   * Handle avatar upload completion
   */
  const handleAvatarComplete = (assetId: string | null) => {
    setAvatarId(assetId);
    if (assetId) {
      toast.success('Profile picture updated');
    }
  };

  return {
    profile: profileQuery.data,
    isLoading: profileQuery.isLoading,
    register,
    errors,
    isDirty,
    isPending: updateProfileMutation.isPending,
    bioHTML,
    setBioHTML,
    onSubmit,
    handleAvatarComplete,
  };
};
