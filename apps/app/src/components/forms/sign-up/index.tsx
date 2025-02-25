'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { Loader } from '@/components/global/loader';
import OtpInput from '@/components/global/otp-input';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useAuthSignUp } from '@/hooks/authentication';
import { Button } from '@learnify/design-system/components/ui/button';

const SignUpForm = () => {
  const {
    register,
    errors,
    verifying,
    creating,
    onGenerateCode,
    onInitiateUserRegistration,
    enteredOtp,
    setEnteredOtp,
  } = useAuthSignUp();

  return (
    <form
      onSubmit={onInitiateUserRegistration}
      className="mt-10 flex flex-col gap-4"
    >
      {verifying ? (
        <div className="mb-5 flex flex-col items-center gap-4">
          <OtpInput otp={enteredOtp} setOtp={setEnteredOtp} />
          <p className="text-muted-foreground text-sm">
            Enter 6-digit verification code
          </p>
        </div>
      ) : (
        LEARNIFY_CONSTANTS.signUpForm.map((field) => (
          <FormGenerator
            {...field}
            key={field.id}
            register={register}
            errors={errors}
          />
        ))
      )}

      {verifying ? (
        <Button type="submit" className="rounded-2xl">
          <Loader loading={creating}>Complete Sign Up</Loader>
        </Button>
      ) : (
        <Button
          type="button"
          className="rounded-2xl"
          onClick={() => onGenerateCode()}
        >
          <Loader loading={creating}>Get Verification Code</Loader>
        </Button>
      )}
    </form>
  );
};
export default SignUpForm;
