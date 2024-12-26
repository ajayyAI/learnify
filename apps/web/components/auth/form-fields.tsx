import type { AuthFormData } from '@/lib/validations/auth';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import type { UseFormReturn } from 'react-hook-form';
import { Icons } from '../icons';

interface FormFieldsProps {
  type: 'login' | 'register' | 'reset' | 'resetWithToken';
  form: UseFormReturn<AuthFormData>;
  isLoading: boolean;
  showPassword: boolean;
  onTogglePassword: () => void;
}

export function EmailField({
  form,
  isLoading,
}: Pick<FormFieldsProps, 'form' | 'isLoading'>) {
  return (
    <FormField
      control={form.control}
      name="email"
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

export function PasswordField({
  form,
  isLoading,
  showPassword,
  onTogglePassword,
  type,
}: FormFieldsProps) {
  return (
    <FormField
      control={form.control}
      name="password"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Password</FormLabel>
          <FormControl>
            <div className="relative">
              <Input
                placeholder={
                  type === 'resetWithToken'
                    ? 'Enter new password'
                    : 'Enter your password'
                }
                type={showPassword ? 'text' : 'password'}
                autoCapitalize="none"
                autoComplete={
                  type === 'login' ? 'current-password' : 'new-password'
                }
                autoCorrect="off"
                disabled={isLoading}
                {...field}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={onTogglePassword}
                disabled={isLoading}
              >
                {showPassword ? (
                  <Icons.eyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Icons.eye className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="sr-only">
                  {showPassword ? 'Hide password' : 'Show password'}
                </span>
              </Button>
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function NameField({
  form,
  isLoading,
}: Pick<FormFieldsProps, 'form' | 'isLoading'>) {
  return (
    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Name</FormLabel>
          <FormControl>
            <Input
              placeholder="Enter your name"
              type="text"
              autoCapitalize="words"
              autoComplete="name"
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

export function ConfirmPasswordField({
  form,
  isLoading,
}: Pick<FormFieldsProps, 'form' | 'isLoading'>) {
  return (
    <FormField
      control={form.control}
      name="confirmPassword"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Confirm Password</FormLabel>
          <FormControl>
            <Input
              placeholder="Confirm your password"
              type="password"
              autoCapitalize="none"
              autoComplete="new-password"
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
}: Pick<FormFieldsProps, 'type' | 'isLoading'>) {
  return (
    <Button type="submit" className="w-full" disabled={isLoading}>
      {isLoading && (
        <Icons.spinner
          className="mr-2 h-4 w-4 animate-spin"
          aria-hidden="true"
        />
      )}
      {type === 'login' && 'Sign In'}
      {type === 'register' && 'Sign Up'}
      {type === 'reset' && 'Send Reset Link'}
      {type === 'resetWithToken' && 'Reset Password'}
    </Button>
  );
}
