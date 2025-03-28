'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { RichTextEditor } from '@/components/global/rich-text-editor';
import { useProfile } from '@/hooks/student';
import type * as React from 'react';

const ProfileEditForm: React.FC = () => {
  const {
    register,
    errors,
    isDirty,
    isPending,
    bioHTML,
    setBioHTML,
    onSubmit,
  } = useProfile();

  const isSubmitDisabled = !isDirty || isPending;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormGenerator
        inputType="input"
        type="text"
        placeholder="Full Name"
        name="name"
        register={register}
        errors={errors}
        label="Name"
      />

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
          disabled={isSubmitDisabled}
        >
          <Loader loading={isPending}>Save</Loader>
        </GradientButton>
      </div>
    </form>
  );
};

export default ProfileEditForm;
