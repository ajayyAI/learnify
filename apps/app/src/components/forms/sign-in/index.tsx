'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useAuthSignIn } from '@/hooks/authentication';

const SignInForm = () => {
  const { isPending, onAuthenticateUser, register, errors } = useAuthSignIn();

  return (
    <form className="mt-8 flex flex-col gap-2" onSubmit={onAuthenticateUser}>
      {LEARNIFY_CONSTANTS.signInForm.map((field) => (
        <FormGenerator
          {...field}
          key={field.id}
          register={register}
          errors={errors}
        />
      ))}
      <GradientButton type="submit" className="mt-4 rounded-2xl">
        <Loader loading={isPending}>Sign In with Email</Loader>
      </GradientButton>
    </form>
  );
};

export default SignInForm;
