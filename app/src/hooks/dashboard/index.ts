import { toast } from '@/components/ui/sonner';
import { DASHBOARD_KEYS } from '@/constants/queries';
import type { PaginatedResponse } from '@/lib/api/api.response.type';
import {
  getDashboardAnalytics,
  getEnrollmentChartData,
  getRecentEnrollments,
  getRecentUsers,
} from '@/services/dashboard-admin-service';
import {
  getAllUsers,
  toggleUserStatus,
  updateUser,
} from '@/services/user-admin-service';
import type {
  EnhancedChartData,
  RecentEnrollment,
  RecentUser,
  User,
} from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Hook to fetch dashboard analytics data with trends
 */
export const useDashboardAnalytics = (options?: {
  enabled?: boolean;
  headers?: HeadersInit;
}) => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.analytics(),
    queryFn: async () => {
      const response = await getDashboardAnalytics(options?.headers);
      if (!response.success || !response.data) {
        throw new Error(
          response.error || 'Failed to fetch dashboard analytics'
        );
      }
      return response.data;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch enrollment chart data for specified months
 */
export const useEnrollmentChartData = (options?: {
  months?: number;
  enabled?: boolean;
  headers?: HeadersInit;
}) => {
  const { months = 12, enabled = true, headers } = options || {};

  return useQuery<EnhancedChartData[]>({
    queryKey: DASHBOARD_KEYS.enrollmentChart(months),
    queryFn: async () => {
      const response = await getEnrollmentChartData(months, headers);
      if (!response.success || !response.data) {
        throw new Error(
          response.error || 'Failed to fetch enrollment chart data'
        );
      }
      return response.data;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch recent enrollments with detailed information
 */
export const useRecentEnrollments = (options?: {
  limit?: number;
  enabled?: boolean;
  headers?: HeadersInit;
}) => {
  const { limit = 5, enabled = true, headers } = options || {};

  return useQuery<RecentEnrollment[]>({
    queryKey: DASHBOARD_KEYS.recentEnrollments(limit),
    queryFn: async () => {
      const response = await getRecentEnrollments(limit, headers);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch recent enrollments');
      }
      return response.data;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

/**
 * Hook to fetch recent users with enrollment statistics
 */
export const useRecentUsers = (options?: {
  limit?: number;
  enabled?: boolean;
  headers?: HeadersInit;
}) => {
  const { limit = 5, enabled = true, headers } = options || {};

  return useQuery<RecentUser[]>({
    queryKey: DASHBOARD_KEYS.recentUsers(limit),
    queryFn: async () => {
      const response = await getRecentUsers(limit, headers);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch recent users');
      }
      return response.data;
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
    queryKey: DASHBOARD_KEYS.users.list({ skip, take }),
    queryFn: async () => {
      const response = await getAllUsers(skip, take);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch users');
      }
      return response.data as PaginatedResponse<User>;
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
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
        queryKey: DASHBOARD_KEYS.users.all(),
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
        queryKey: DASHBOARD_KEYS.users.all(),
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
