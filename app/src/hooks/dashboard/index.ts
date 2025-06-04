import { toast } from '@/components/ui/sonner';
import type { PaginatedResponse } from '@/lib/api/api.response.type';
import {
  getAllUsers,
  getDashboardAnalytics,
  getEnrollmentChartData,
  getRecentEnrollments,
  getRecentUsers,
  getUserById,
  toggleUserStatus,
  updateUser,
} from '@/services/user-service';
import type { User } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Enhanced chart data type for enrollment and revenue data
 */
export interface EnhancedChartData {
  name: string;
  enrollments: number;
  revenue: number;
}

/**
 * Query keys for dashboard data
 */
const DASHBOARD_KEYS = {
  analytics: ['dashboard', 'analytics'] as const,
  enrollmentChart: ['dashboard', 'enrollment-chart'] as const,
  recentEnrollments: ['dashboard', 'recent-enrollments'] as const,
  recentUsers: ['dashboard', 'recent-users'] as const,
  users: {
    all: ['dashboard', 'users', 'all'] as const,
    detail: (id: string) => ['dashboard', 'users', 'detail', id] as const,
  },
};

/**
 * Hook to fetch dashboard analytics data
 */
export const useDashboardAnalytics = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.analytics,
    queryFn: async () => {
      const response = await getDashboardAnalytics();
      if (!response.success || !response.data) {
        throw new Error(
          response.error || 'Failed to fetch dashboard analytics'
        );
      }
      return response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch enrollment chart data
 */
export const useEnrollmentChartData = (options?: {
  months?: number;
  enabled?: boolean;
}) => {
  const { months = 12, enabled = true } = options || {};

  return useQuery<EnhancedChartData[]>({
    queryKey: [...DASHBOARD_KEYS.enrollmentChart, { months }],
    queryFn: async () => {
      const response = await getEnrollmentChartData(months);
      if (!response.success || !response.data) {
        throw new Error(
          response.error || 'Failed to fetch enrollment chart data'
        );
      }

      // Transform the API response to match our EnhancedChartData interface
      return response.data.map(
        (item: { name: string; enrollments?: number; revenue?: number }) => ({
          name: item.name,
          enrollments: item.enrollments || 0,
          revenue: item.revenue || 0,
        })
      );
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch recent enrollments
 */
export const useRecentEnrollments = (options?: {
  limit?: number;
  enabled?: boolean;
}) => {
  // Default limit set to 5 as requested
  const { limit = 5, enabled = true } = options || {};

  return useQuery({
    queryKey: [...DASHBOARD_KEYS.recentEnrollments, { limit }],
    queryFn: async () => {
      const response = await getRecentEnrollments(limit);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch recent enrollments');
      }
      return response;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch recent users
 */
export const useRecentUsers = (options?: {
  limit?: number;
  enabled?: boolean;
}) => {
  // Default limit set to 5 as requested
  const { limit = 5, enabled = true } = options || {};

  return useQuery({
    queryKey: [...DASHBOARD_KEYS.recentUsers, { limit }],
    queryFn: async () => {
      const response = await getRecentUsers(limit);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch recent users');
      }
      return response;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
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
