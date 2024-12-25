'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '@learnify/design-system/components/ui/form';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ConfirmPasswordField,
  EmailField,
  NameField,
  PasswordField,
  SubmitButton,
} from './form-fields';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const registerSchema = loginSchema
  .extend({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

const resetSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

const resetWithTokenSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
        'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character'
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type AuthFormType = 'login' | 'register' | 'reset' | 'resetWithToken';

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type ResetValues = z.infer<typeof resetSchema>;
type ResetWithTokenValues = z.infer<typeof resetWithTokenSchema>;

export type FormData =
  | LoginValues
  | RegisterValues
  | ResetValues
  | ResetWithTokenValues;

interface AuthFormProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSubmit'> {
  type: AuthFormType;
  onSubmit: (data: FormData) => Promise<void>;
}

const getSchema = (type: AuthFormType) => {
  switch (type) {
    case 'login':
      return loginSchema;
    case 'register':
      return registerSchema;
    case 'reset':
      return resetSchema;
    case 'resetWithToken':
      return resetWithTokenSchema;
    default:
      return loginSchema;
  }
};

export function AuthForm({
  type,
  onSubmit,
  className,
  ...props
}: AuthFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const schema = getSchema(type);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      ...(type === 'login' || type === 'register' || type === 'reset'
        ? { email: '' }
        : {}),
      ...(type === 'login' || type === 'register' || type === 'resetWithToken'
        ? { password: '' }
        : {}),
      ...(type === 'register' || type === 'resetWithToken'
        ? { confirmPassword: '', name: '' }
        : {}),
    } as FormData,
    mode: 'onChange',
  });

  async function handleSubmit(data: FormData) {
    setIsLoading(true);
    try {
      await onSubmit(data);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form
        className={cn('grid gap-4', className)}
        onSubmit={form.handleSubmit(handleSubmit)}
        {...props}
      >
        {type === 'register' && <NameField form={form} isLoading={isLoading} />}
        {(type === 'login' || type === 'register' || type === 'reset') && (
          <EmailField form={form} isLoading={isLoading} />
        )}

        {(type === 'login' ||
          type === 'register' ||
          type === 'resetWithToken') && (
          <PasswordField
            form={form}
            type={type}
            isLoading={isLoading}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
          />
        )}

        {(type === 'register' || type === 'resetWithToken') && (
          <ConfirmPasswordField form={form} isLoading={isLoading} />
        )}

        <SubmitButton type={type} isLoading={isLoading} />
      </form>
    </Form>
  );
}
