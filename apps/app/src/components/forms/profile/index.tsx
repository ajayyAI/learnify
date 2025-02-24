'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { ImageUpload } from '@/components/global/image-upload';
import { Loader } from '@/components/global/loader';
import { RichTextEditor } from '@/components/global/rich-text-editor';
import { useProfile } from '@/hooks/student';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useEffect, useState } from 'react';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { ProfileEditSchema } from './schema';

export type ProfileFormData = z.infer<typeof ProfileEditSchema>;

const ProfileEditForm: React.FC = () => {
  const { profile, updateProfile, isPending } = useProfile();
  const [bioHTML, setBioHTML] = useState<string>(profile.bio || '');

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
  }, [bioHTML, setValue]);

  const handleImageChange = (files: FileList | null) => {
    setValue('image', files || undefined, { shouldValidate: true });
  };

  const onSubmit = (data: ProfileFormData) => {
    updateProfile(data);
    toast.success('Profile updated successfully');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <ImageUpload
          defaultImage={profile.image}
          onChange={handleImageChange}
          error={errors.image?.message as string}
          size="lg"
          label="Profile Picture"
        />

        <div className="flex flex-1 flex-col gap-4">
          <FormGenerator
            inputType="input"
            type="text"
            placeholder="First Name"
            name="firstName"
            register={register}
            errors={errors}
            label="First Name"
          />
          <FormGenerator
            inputType="input"
            type="text"
            placeholder="Last Name"
            name="lastName"
            register={register}
            errors={errors}
            label="Last Name"
          />
        </div>
      </div>

      <FormGenerator
        inputType="input"
        type="text"
        placeholder="Headline"
        name="headline"
        register={register}
        errors={errors}
        label="Headline"
      />

      <div>
        <label
          htmlFor="bio-editor"
          className="mb-2 block font-medium text-themeTextWhite"
        >
          Bio
        </label>
        <RichTextEditor
          id="bio-editor"
          variant="profile"
          value={bioHTML}
          onChange={setBioHTML}
          error={errors.bio?.message as string | undefined}
        />
      </div>

      <div className="flex justify-end">
        <GradientButton
          type="submit"
          className="w-[80px]"
          disabled={!isDirty || isPending}
        >
          <Loader loading={isPending}>Save</Loader>
        </GradientButton>
      </div>
    </form>
  );
};

export default ProfileEditForm;
