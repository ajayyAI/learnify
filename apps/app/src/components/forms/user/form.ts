import { zodResolver } from '@hookform/resolvers/zod';
import { type User, UserRole } from '@learnify/types';
import { useForm } from 'react-hook-form';
import { type UserFormValues, userFormSchema } from './schema';

/**
 * Hook for managing user form state and validation
 * @param initialData Optional initial user data for edit mode
 * @returns Form methods and state
 */
export const useUserForm = (initialData?: User) => {
  const isAdmin = initialData?.role === 'ADMIN';

  const defaultValues: Partial<UserFormValues> = {
    name: initialData?.name || '',
    // Only set role if not admin, otherwise use ADMIN as a string literal for display
    role: isAdmin
      ? ('ADMIN' as const) // Type-safe approach using const assertion
      : (initialData?.role as UserRole.INSTRUCTOR | UserRole.STUDENT) ||
        UserRole.STUDENT,
    isActive: initialData?.isActive ?? true,
    emailVerified: initialData?.emailVerified ?? false,
    bio: initialData?.bio || '',
    headline: initialData?.headline || '',
  };

  return useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues,
    mode: 'onChange',
  });
};
