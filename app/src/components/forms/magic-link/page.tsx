'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { type AuthOptions, useAuthMagicLink } from '@/hooks/authentication';

export interface MagicLinkFormProps {
  /**
   * Optional callback function to execute after successful magic link send
   */
  onSuccess?: () => void;

  /**
   * Optional URL to redirect to after successful sign-in via magic link
   */
  callbackURL?: string;

  /**
   * Whether to redirect after successful sign-in
   * @default false
   */
  shouldRedirect?: boolean;
}

const MagicLinkForm = ({
  onSuccess,
  callbackURL,
  shouldRedirect = false,
}: MagicLinkFormProps = {}) => {
  // Configure auth options
  const authOptions: AuthOptions = {
    onSuccess,
    callbackURL,
    shouldRedirect,
  };

  const { register, errors, loading, sent, onSubmit } =
    useAuthMagicLink(authOptions);

  if (sent) {
    return (
      <div className="mt-8 rounded-xl border border-white/30 bg-gray-800/20 p-4 backdrop-blur-sm">
        <h6 className="mb-2 font-medium text-themeTextWhite">
          Magic Link Sent!
        </h6>
        <p className="text-sm text-themeTextGray">
          We've sent a login link to your email. Click the link to sign in.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
      <FormGenerator
        inputType="input"
        type="email"
        placeholder="Email"
        name="email"
        register={register}
        errors={errors}
      />
      <GradientButton type="submit" className="mt-2 rounded-2xl">
        <Loader loading={loading}>Send Magic Link</Loader>
      </GradientButton>
    </form>
  );
};

export default MagicLinkForm;
