'use client';

import { ProfileEditSchema } from '@/components/forms/profile/schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

export type ProfileFormData = z.infer<typeof ProfileEditSchema>;

export interface Profile {
  firstName: string;
  lastName: string;
  headline?: string;
  bio?: string;
  image?: string;
}

const uploadImageToS3 = async (file: File): Promise<string> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(`https://s3-bucket-url.com/${file.name}`);
    }, 1000);
  });
};

export const useProfile = () => {
  const [profile, setProfile] = useState<Profile>({
    firstName: 'John',
    lastName: 'Doe',
    headline: 'Software Developer',
    bio: '<p>This is my bio</p>',
    image: 'https://dummyimage.com/300',
  });
  const [isPending, setIsPending] = useState(false);
  const [bioHTML, setBioHTML] = useState<string>(profile.bio || '');
  const [isBioModified, setIsBioModified] = useState(false);
  const [isImageModified, setIsImageModified] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(ProfileEditSchema),
    defaultValues: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      headline: profile.headline || '',
      bio: profile.bio || '',
      image: undefined,
    },
  });

  useEffect(() => {
    setValue('bio', bioHTML, { shouldDirty: true });
    setIsBioModified(bioHTML !== profile.bio);
  }, [bioHTML, setValue, profile.bio]);

  const handleImageChange = (files: FileList | null) => {
    setValue('image', files || undefined, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setIsImageModified(!!files && files.length > 0);
  };

  const isFormModified = isDirty || isBioModified || isImageModified;
  const hasValidationErrors = Object.keys(errors).length > 0;

  const updateProfile = async (data: ProfileFormData) => {
    if (!isFormModified || hasValidationErrors) {
      return;
    }

    setIsPending(true);
    try {
      let imageUrl = profile.image;
      if (data.image && data.image.length > 0) {
        const file = data.image[0];
        imageUrl = await uploadImageToS3(file);
      }

      const updatedProfile = {
        firstName: data.firstName,
        lastName: data.lastName,
        headline: data.headline,
        bio: data.bio,
        image: imageUrl,
      };

      setProfile(updatedProfile);
      setIsBioModified(false);
      setIsImageModified(false);

      toast.success('Profile updated successfully');
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Profile update failed:', error);
      toast.error('Failed to update profile');
    } finally {
      setIsPending(false);
    }
  };

  const onSubmit = handleSubmit(updateProfile);

  return {
    profile,
    isPending,
    register,
    errors,
    isFormModified,
    hasValidationErrors,
    onSubmit,
    bioHTML,
    setBioHTML,
    handleImageChange,
  };
};
