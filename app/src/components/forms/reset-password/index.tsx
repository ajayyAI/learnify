'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { useAuthResetPassword } from '@/hooks/authentication';

const ResetPasswordForm = ({ token }: { token: string }) => {
  const { register, errors, loading, success, onSubmit } =
    useAuthResetPassword(token);

  if (success) {
    return (
      <div className="mt-8 rounded-xl border border-white/30 bg-gray-800/20 p-4 backdrop-blur-sm">
        <h6 className="mb-2 font-medium text-themeTextWhite">
          Password Reset Successful!
        </h6>
        <p className="text-sm text-themeTextGray">
          Your password has been reset successfully. You can now sign in with
          your new password.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
      <FormGenerator
        inputType="input"
        type="password"
        placeholder="New Password"
        name="password"
        register={register}
        errors={errors}
      />
      <FormGenerator
        inputType="input"
        type="password"
        placeholder="Confirm Password"
        name="confirmPassword"
        register={register}
        errors={errors}
      />
      <GradientButton type="submit" className="mt-2 rounded-2xl">
        <Loader loading={loading}>Reset Password</Loader>
      </GradientButton>
    </form>
  );
};

export default ResetPasswordForm;
