import {
  FORM_TYPES,
  type FormData,
  type FormType,
} from '@/lib/validations/auth';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import type { Path, UseFormReturn } from 'react-hook-form';
import { Icons } from '../icons';

interface FormFieldsProps<T extends FormType> {
  type: T;
  form: UseFormReturn<FormData<T>>;
  isLoading: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
}

export function EmailField<T extends FormType>({
  form,
  isLoading,
}: Pick<FormFieldsProps<T>, 'form' | 'isLoading'>) {
  type FormValues = FormData<T>;
  return (
    <FormField
      control={form.control}
      name={'email' as Path<FormValues>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input
              placeholder="name@example.com"
              type="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect="off"
              disabled={isLoading}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function PasswordField<T extends FormType>({
  form,
  isLoading,
  type,
  showPassword,
  onTogglePassword,
}: FormFieldsProps<T>) {
  type FormValues = FormData<T>;
  return (
    <FormField
      control={form.control}
      name={'password' as Path<FormValues>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Password</FormLabel>
          <FormControl>
            <div className="relative">
              <Input
                placeholder={
                  type === FORM_TYPES.REGISTER ? '••••••••' : 'Enter password'
                }
                type={showPassword ? 'text' : 'password'}
                autoCapitalize="none"
                autoComplete={
                  type === FORM_TYPES.REGISTER
                    ? 'new-password'
                    : 'current-password'
                }
                autoCorrect="off"
                disabled={isLoading}
                {...field}
              />
              {onTogglePassword && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={onTogglePassword}
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <Icons.eye className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Icons.eyeOff className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="sr-only">
                    {showPassword ? 'Hide password' : 'Show password'}
                  </span>
                </Button>
              )}
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function NameField<T extends FormType>({
  form,
  isLoading,
}: Pick<FormFieldsProps<T>, 'form' | 'isLoading'>) {
  type FormValues = FormData<T>;
  return (
    <FormField
      control={form.control}
      name={'name' as Path<FormValues>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Name</FormLabel>
          <FormControl>
            <Input
              placeholder="John Doe"
              autoCapitalize="words"
              autoComplete="name"
              autoCorrect="off"
              disabled={isLoading}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function ConfirmPasswordField<T extends FormType>({
  form,
  isLoading,
}: Pick<FormFieldsProps<T>, 'form' | 'isLoading'>) {
  type FormValues = FormData<T>;
  return (
    <FormField
      control={form.control}
      name={'confirmPassword' as Path<FormValues>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Confirm Password</FormLabel>
          <FormControl>
            <Input
              placeholder="••••••••"
              type="password"
              autoCapitalize="none"
              autoComplete="new-password"
              autoCorrect="off"
              disabled={isLoading}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SubmitButton({
  type,
  isLoading,
}: Pick<FormFieldsProps<FormType>, 'type' | 'isLoading'>) {
  return (
    <Button type="submit" disabled={isLoading} className="w-full">
      {isLoading && (
        <Icons.spinner
          className="mr-2 h-4 w-4 animate-spin"
          aria-hidden="true"
        />
      )}
      {type === FORM_TYPES.LOGIN && 'Sign In'}
      {type === FORM_TYPES.REGISTER && 'Sign Up'}
      {type === FORM_TYPES.RESET && 'Send Reset Link'}
      {type === FORM_TYPES.RESET_WITH_TOKEN && 'Reset Password'}
      <span className="sr-only">
        {type === FORM_TYPES.LOGIN && 'Sign in to your account'}
        {type === FORM_TYPES.REGISTER && 'Create an account'}
        {type === FORM_TYPES.RESET && 'Send password reset link'}
        {type === FORM_TYPES.RESET_WITH_TOKEN && 'Reset your password'}
      </span>
    </Button>
  );
}
