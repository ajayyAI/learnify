'use client';

import { ProfileEditSchema } from '@/components/forms/profile/schema';
import type { PaginationMeta } from '@/lib/api/types';
import { getProfile, updateProfile } from '@/services';
import { getCourseById } from '@/services/course-service';
import { getUserEnrollments } from '@/services/enrollment-service';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Course } from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { useSession } from '../session';

export type ProfileFormData = z.infer<typeof ProfileEditSchema>;

interface User {
  name: string;
  headline?: string;
  bio?: string;
}

const queryKey = ['profile'];

export const useProfile = () => {
  const queryClient = useQueryClient();

  const {
    data: profile,
    isLoading,
    error,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await getProfile();
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to fetch profile');
      }
      return response.data as User;
    },
  });

  const [bioHTML, setBioHTML] = useState(profile?.bio || '');

  useEffect(() => {
    if (profile) {
      setBioHTML(profile.bio || '');
    }
  }, [profile]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(ProfileEditSchema),
    defaultValues: {
      name: profile?.name || '',
      headline: profile?.headline || '',
      bio: profile?.bio || '',
    },
  });

  useEffect(() => {
    if (profile) {
      setValue('name', profile.name);
      setValue('headline', profile.headline || '');
      setValue('bio', profile.bio || '');
    }
  }, [profile, setValue]);

  useEffect(() => {
    setValue('bio', bioHTML, { shouldDirty: true });
  }, [bioHTML, setValue]);

  const { mutate, isPending } = useMutation({
    mutationFn: (data: Partial<User>) => updateProfile(data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey });

      const previousProfile = queryClient.getQueryData<User>(queryKey);

      queryClient.setQueryData<User>(queryKey, (old) => {
        if (!old) return previousProfile;
        return { ...old, ...newData };
      });

      return { previousProfile };
    },
    onSuccess: (response) => {
      if (response.success && response.data) {
        toast.success('Profile updated successfully');
      } else {
        toast.error(response.message || 'Failed to update profile');
        queryClient.invalidateQueries({ queryKey });
      }
    },
    onError: (error, _newData, context) => {
      if (context?.previousProfile) {
        queryClient.setQueryData(queryKey, context.previousProfile);
      }
      toast.error(error?.message || 'Error updating profile');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const onSubmit = handleSubmit((data) => {
    mutate({
      name: data.name,
      headline: data.headline,
      bio: data.bio,
    });
  });

  return {
    profile,
    isLoading,
    error,
    register,
    errors,
    isDirty,
    isPending,
    bioHTML,
    setBioHTML,
    onSubmit,
  };
};

/**
 * Combined course data with enrollment progress
 */
export type EnrolledCourse = Course & {
  progressPercentage: number;
  enrollmentId: string;
};

export const useEnrolledCourses = (params?: {
  skip?: number;
  take?: number;
  status?: string;
  includeProgress?: boolean;
  includeCertificate?: boolean;
}) => {
  const { user, isPending } = useSession();

  return useQuery<
    { courses: EnrolledCourse[]; pagination: PaginationMeta },
    Error
  >({
    queryKey: user?.id ? ['enrollments', user.id, params] : ['enrollments'],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      const enrollResponse = await getUserEnrollments(user.id, params);
      if (!enrollResponse.success || !enrollResponse.data) {
        throw new Error(
          enrollResponse.error || 'Failed to fetch enrolled courses'
        );
      }
      const enrollments = enrollResponse.data.items;
      const pagination = enrollResponse.data.pagination;
      // Fetch full course data for each enrollment
      const coursePromises = enrollments.map((e) =>
        getCourseById(e.courseId, { includeRelations: true })
      );
      const courseResponses = await Promise.all(coursePromises);
      const courses: EnrolledCourse[] = courseResponses.map((res, idx) => {
        const e = enrollments[idx];
        if (!res.success || !res.data) {
          throw new Error(res.error || `Failed to fetch course ${e.courseId}`);
        }
        return {
          ...res.data,
          progressPercentage: e.progressPercentage,
          enrollmentId: e.id,
        };
      });
      return { courses, pagination };
    },
    enabled: !!user?.id && !isPending,
  });
};
