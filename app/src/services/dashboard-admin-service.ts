import { apiClient } from '@/lib/api/api-client';
import type {
  ChartData,
  DashboardAnalyticsResponse,
  Enrollment,
} from '@/types';
import type { User } from '@sentry/nextjs';
import { DASHBOARD_BASE_PATH } from './constants';

/**
 * Get dashboard analytics data.
 * @returns Dashboard analytics data with trends.
 */
export const getDashboardAnalytics = () => {
  return apiClient<DashboardAnalyticsResponse>(
    `${DASHBOARD_BASE_PATH}/analytics`
  );
};

/**
 * Get enrollment chart data.
 * @param months Number of months to include in the chart.
 * @returns Enrollment chart data.
 */
export const getEnrollmentChartData = (months = 12) => {
  return apiClient<ChartData[]>(`${DASHBOARD_BASE_PATH}/enrollment-chart`, {
    params: { months },
  });
};

/**
 * Get recent enrollments.
 * @param limit Number of recent enrollments to return.
 * @returns Recent enrollments.
 */
export const getRecentEnrollments = (limit = 10) => {
  return apiClient<Enrollment[]>(`${DASHBOARD_BASE_PATH}/recent-enrollments`, {
    params: { limit },
  });
};

/**
 * Get recent users.
 * @param limit Number of recent users to return.
 * @returns Recent users.
 */
export const getRecentUsers = (limit = 10) => {
  return apiClient<User[]>(`${DASHBOARD_BASE_PATH}/recent-users`, {
    params: { limit },
  });
};
