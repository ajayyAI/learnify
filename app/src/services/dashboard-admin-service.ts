import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  DashboardAnalyticsResponse,
  EnhancedChartData,
  RecentEnrollment,
  RecentUser,
} from '@/types';
import { DASHBOARD_BASE_PATH } from './constants';

/**
 * Get dashboard analytics data with trends
 * @param headers Optional headers for authentication
 * @returns Dashboard analytics data with trends
 */
export const getDashboardAnalytics = async (
  headers?: HeadersInit
): Promise<ApiClientResponse<DashboardAnalyticsResponse>> => {
  try {
    const response = await apiClient<DashboardAnalyticsResponse>(
      `${DASHBOARD_BASE_PATH}/analytics`,
      {
        method: 'GET',
        cache: 'no-store',
        headers,
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch dashboard analytics',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get enrollment chart data for specified months
 * @param months Number of months to include in the chart (default: 12)
 * @param headers Optional headers for authentication
 * @returns Enhanced chart data with enrollments and revenue
 */
export const getEnrollmentChartData = async (
  months = 12,
  headers?: HeadersInit
): Promise<ApiClientResponse<EnhancedChartData[]>> => {
  try {
    const response = await apiClient<EnhancedChartData[]>(
      `${DASHBOARD_BASE_PATH}/enrollment-chart`,
      {
        method: 'GET',
        cache: 'no-store',
        params: { months },
        headers,
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch enrollment chart data',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get recent enrollments with user and course details
 * @param limit Number of recent enrollments to return (default: 10)
 * @param headers Optional headers for authentication
 * @returns Recent enrollments with detailed information
 */
export const getRecentEnrollments = async (
  limit = 10,
  headers?: HeadersInit
): Promise<ApiClientResponse<RecentEnrollment[]>> => {
  try {
    const response = await apiClient<RecentEnrollment[]>(
      `${DASHBOARD_BASE_PATH}/recent-enrollments`,
      {
        method: 'GET',
        cache: 'no-store',
        params: { limit },
        headers,
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch recent enrollments',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get recent users with enrollment statistics
 * @param limit Number of recent users to return (default: 10)
 * @param headers Optional headers for authentication
 * @returns Recent users with enrollment and course creation counts
 */
export const getRecentUsers = async (
  limit = 10,
  headers?: HeadersInit
): Promise<ApiClientResponse<RecentUser[]>> => {
  try {
    const response = await apiClient<RecentUser[]>(
      `${DASHBOARD_BASE_PATH}/recent-users`,
      {
        method: 'GET',
        cache: 'no-store',
        params: { limit },
        headers,
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch recent users',
      status: 500,
      success: false,
    };
  }
};
