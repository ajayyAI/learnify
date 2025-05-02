'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { type AuthOptions, useAuthSignIn } from '@/hooks/authentication';

export interface SignInFormProps {
  /**
   * Optional callback function to execute after successful sign-in
   */
  onSuccess?: () => void;

  /**
   * Optional URL to redirect to after successful sign-in
   * If not provided, user stays on the current page
   */
  callbackURL?: string;

  /**
   * Whether to redirect after successful sign-in
   * @default false - Stay on the same page if in a modal
   */
  shouldRedirect?: boolean;
}

const SignInForm = ({
  onSuccess,
  callbackURL,
  shouldRedirect = false,
}: SignInFormProps = {}) => {
  // Configure auth options
  const authOptions: AuthOptions = {
    onSuccess,
    callbackURL,
    shouldRedirect,
  };

  const { isPending, onAuthenticateUser, register, errors } =
    useAuthSignIn(authOptions);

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
