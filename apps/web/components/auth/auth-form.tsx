'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '@learnify/design-system/components/ui/form';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  ConfirmPasswordField,
  EmailField,
  NameField,
  PasswordField,
  SubmitButton,
} from './form-fields';
import { authSchema, type AuthFormData } from '@/lib/validations/auth';

export type AuthFormType = keyof AuthFormData;

interface AuthFormProps<T extends AuthFormType>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSubmit'> {
  type: T;
  onSubmit: (data: AuthFormData[T]) => Promise<void>;
}

export function AuthForm<T extends AuthFormType>({
  type,
  onSubmit,
  className,
  ...props
}: AuthFormProps<T>) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<AuthFormData[T]>({
    resolver: zodResolver(authSchema[type]),
    defaultValues: (() => {
      switch (type) {
        case 'login':
          return {
            email: '',
            password: '',
          };
        case 'register':
          return {
            email: '',
            password: '',
            name: '',
            confirmPassword: '',
          };
        case 'reset':
          return {
            email: '',
          };
        case 'resetWithToken':
          return {
            password: '',
            confirmPassword: '',
          };
        default:
          return {} as AuthFormData[T];
      }
    })(),
    mode: 'onChange',
  });

  async function handleSubmit(data: AuthFormData[T]) {
    setIsLoading(true);
    try {
      await onSubmit(data);
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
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
