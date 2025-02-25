import { SignInSchema } from '@/components/forms/sign-in/schema';
import { SignUpSchema } from '@/components/forms/sign-up/schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

export const useAuthSignIn = () => {
  const {
    register,
    formState: { errors },
    reset,
    handleSubmit,
  } = useForm<z.infer<typeof SignInSchema>>({
    resolver: zodResolver(SignInSchema),
    mode: 'onBlur',
  });

  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const dummyAuth = async (email: string, password: string) => {
    setIsPending(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsPending(false);

    if (email === 'user@example.com' && password === 'password123') {
      reset();
      toast('Success', {
        description: 'Welcome back!',
      });
      router.push('/callback/sign-in');
    } else {
      toast('Error', {
        description: 'Email or password is incorrect. Please try again.',
      });
    }
  };

  const onAuthenticateUser = handleSubmit((values) => {
    dummyAuth(values.email, values.password);
  });

  return {
    onAuthenticateUser,
    isPending,
    register,
    errors,
  };
};

export const useAuthSignUp = () => {
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');

  const {
    register,
    formState: { errors },
    reset,
    handleSubmit,
    getValues,
  } = useForm<z.infer<typeof SignUpSchema>>({
    resolver: zodResolver(SignUpSchema),
    mode: 'onBlur',
  });

  const router = useRouter();

  const generateOtp = () =>
    Math.floor(100000 + Math.random() * 900000).toString();

  const onGenerateCode = async (email: string, _password: string) => {
    try {
      setCreating(true);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const code = generateOtp();
      setOtpCode(code);
      toast('Verification Sent', {
        description: `Demo code: ${code} (Simulated email to ${email})`,
      });
      setVerifying(true);
    } finally {
      setCreating(false);
    }
  };

  const onInitiateUserRegistration = handleSubmit(async () => {
    try {
      setCreating(true);

      if (enteredOtp !== otpCode) {
        throw new Error('Invalid verification code');
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
      reset();

      toast('Success', {
        description: 'Account created successfully!',
      });
      router.push('/');
    } catch (error) {
      toast('Error', {
        description:
          error instanceof Error ? error.message : 'Verification failed',
      });
    } finally {
      setCreating(false);
      setVerifying(false);
    }
  });

  return {
    register,
    errors,
    onGenerateCode: () =>
      onGenerateCode(getValues('email'), getValues('password')),
    onInitiateUserRegistration,
    verifying,
    creating,
    enteredOtp,
    setEnteredOtp,
    getValues,
  };
};
