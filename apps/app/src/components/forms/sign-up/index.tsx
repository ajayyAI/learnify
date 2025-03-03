'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useAuthSignUp } from '@/hooks/authentication';

const SignUpForm = () => {
  const { register, errors, loading, onSubmit } = useAuthSignUp();
  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-2">
      {LEARNIFY_CONSTANTS.signUpForm.map((field) => (
        <FormGenerator
          {...field}
          key={field.id}
          register={register}
          errors={errors}
        />
      ))}
      <GradientButton type="submit" className="mt-4 rounded-2xl">
        <Loader loading={loading}>Sign Up</Loader>
      </GradientButton>
    </form>
  );
};

export default SignUpForm;
