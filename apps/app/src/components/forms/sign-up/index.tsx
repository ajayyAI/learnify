'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { type AuthOptions, useAuthSignUp } from '@/hooks/authentication';

export interface SignUpFormProps {
  /**
   * Optional callback function to execute after successful sign-up
   */
  onSuccess?: () => void;

  /**
   * Optional URL to redirect to after successful sign-up
   * If not provided, user will be redirected to verification page
   */
  callbackURL?: string;

  /**
   * Whether to redirect after successful sign-up
   * @default false - Stay on the same page if in a modal
   */
  shouldRedirect?: boolean;
}

const SignUpForm = ({
  onSuccess,
  callbackURL,
  shouldRedirect = false,
}: SignUpFormProps = {}) => {
  // Configure auth options
  const authOptions: AuthOptions = {
    onSuccess,
    callbackURL,
    shouldRedirect,
  };

  const { register, errors, loading, onSubmit } = useAuthSignUp(authOptions);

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
