import {
  getAllUsers,
  getUserById,
  toggleUserStatus,
  updateUser,
} from '@/services/user-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { PaginatedResponse, User } from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Query keys for dashboard data
 */
const DASHBOARD_KEYS = {
  users: {
    all: ['dashboard', 'users', 'all'] as const,
    detail: (id: string) => ['dashboard', 'users', 'detail', id] as const,
  },
};

/**
 * Hook to fetch all users for the admin dashboard with pagination
 */
export const useUsersTable = (options?: {
  skip?: number;
  take?: number;
  enabled?: boolean;
}) => {
  const { skip = 0, take = 10, enabled = true } = options || {};

  return useQuery({
    queryKey: [...DASHBOARD_KEYS.users.all, { skip, take }],
    queryFn: async () => {
      const response = await getAllUsers(skip, take);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch users');
      }
      return response.data as PaginatedResponse<User>;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false, // Disable automatic refetching on window focus
    placeholderData: (previousData) => previousData, // Keep previous data while loading new data
  });
};

/**
 * Hook to fetch a single user by ID
 */
export const useUserDetail = (
  userId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.users.detail(userId),
    queryFn: async () => {
      const response = await getUserById(userId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch user details');
      }
      return response.data;
    },
    enabled: options?.enabled ?? !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to update a user
 */
export const useUpdateUser = (options?: {
  onSuccess?: (data: User) => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      data,
    }: {
      userId: string;
      data: Partial<User>;
    }): Promise<User> => {
      const response = await updateUser(userId, data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update user');
      }
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({
        queryKey: DASHBOARD_KEYS.users.all,
      });
      queryClient.invalidateQueries({
        queryKey: DASHBOARD_KEYS.users.detail(data.id),
      });

      toast.success('User updated successfully');
      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update user');
      options?.onError?.(
        error instanceof Error ? error : new Error('Failed to update user')
      );
    },
  });
};

/**
 * Hook to toggle user active status
 */
export const useToggleUserStatus = (options?: {
  onSuccess?: (data: User) => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      isActive,
    }: {
      userId: string;
      isActive: boolean;
    }): Promise<User> => {
      const response = await toggleUserStatus(userId, isActive);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update user status');
      }
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({
        queryKey: DASHBOARD_KEYS.users.all,
      });
      queryClient.invalidateQueries({
        queryKey: DASHBOARD_KEYS.users.detail(data.id),
      });

      toast.success(
        `User ${data.isActive ? 'activated' : 'deactivated'} successfully`
      );
      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update user status');
      options?.onError?.(
        error instanceof Error
          ? error
          : new Error('Failed to update user status')
      );
    },
  });
};
