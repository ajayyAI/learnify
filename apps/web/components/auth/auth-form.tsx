'use client';

import {
  FORM_TYPES,
  type FormData,
  type FormType,
  defaultFormValues,
  formSchemas,
} from '@/lib/validations/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '@learnify/design-system/components/ui/form';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';
import { useState } from 'react';
import { type DefaultValues, useForm } from 'react-hook-form';
import {
  ConfirmPasswordField,
  EmailField,
  NameField,
  PasswordField,
  SubmitButton,
} from './form-fields';

type AuthFormProps<T extends FormType> = Readonly<{
  type: T;
  onSubmit: (data: FormData<T>) => Promise<void>;
  className?: string;
}> &
  Omit<React.ComponentPropsWithoutRef<'form'>, 'onSubmit'>;

export function AuthForm<T extends FormType>({
  type,
  onSubmit,
  className,
  ...props
}: AuthFormProps<T>) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormData<T>>({
    resolver: zodResolver(formSchemas[type]),
    defaultValues: defaultFormValues[type] as DefaultValues<FormData<T>>,
    mode: 'onChange',
  });

  async function handleSubmit(data: FormData<T>) {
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
        {type === FORM_TYPES.REGISTER && (
          <NameField form={form} isLoading={isLoading} />
        )}
        {(type === FORM_TYPES.LOGIN ||
          type === FORM_TYPES.REGISTER ||
          type === FORM_TYPES.RESET) && (
          <EmailField form={form} isLoading={isLoading} />
        )}
        {(type === FORM_TYPES.LOGIN ||
          type === FORM_TYPES.REGISTER ||
          type === FORM_TYPES.RESET_WITH_TOKEN) && (
          <PasswordField
            form={form}
            type={type}
            isLoading={isLoading}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
          />
        )}
        {(type === FORM_TYPES.REGISTER ||
          type === FORM_TYPES.RESET_WITH_TOKEN) && (
          <ConfirmPasswordField form={form} isLoading={isLoading} />
        )}
        <SubmitButton type={type} isLoading={isLoading} />
      </form>
    </Form>
  );
}
