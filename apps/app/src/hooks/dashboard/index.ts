import {
  getCategoriesData,
  getCoursesData,
  getDashboardAnalytics,
  getRecentEnrollments,
  getRecentUsers,
  getUsersData,
} from '@/actions/dashboard';
import { dashboardAnalytics } from '@/actions/mock2';
import { useQuery } from '@tanstack/react-query';

type AnalyticsValue = {
  current: number;
  previous: number;
  percentChange: number;
};

/**
 * Calculate trend data from analytics value
 */
const calculateTrend = (data: AnalyticsValue | undefined) => {
  if (!data) return undefined;

  return {
    value: data.percentChange,
    positive: data.percentChange > 0,
  };
};

/**
 * Hook to fetch dashboard analytics with processed trend data
 */
export const useDashboardAnalytics = () => {
  const query = useQuery({
    queryKey: ['admin', 'dashboard', 'analytics'],
    queryFn: getDashboardAnalytics,
  });

  // Process the trend data
  const processedData = query.data
    ? {
        ...query.data,
        trends: {
          users: calculateTrend(query.data.data?.activeUsers),
          courses: calculateTrend(query.data.data?.coursesCreated),
          enrollments: calculateTrend(query.data.data?.newEnrollments),
          revenue: calculateTrend(query.data.data?.revenue),
        },
      }
    : undefined;

  return {
    ...query,
    data: processedData,
  };
};

/**
 * Hook to fetch recent users
 */
export const useRecentUsers = () => {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'recent-users'],
    queryFn: getRecentUsers,
  });
};

/**
 * Hook to fetch recent course enrollments
 */
export const useRecentEnrollments = () => {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'recent-enrollments'],
    queryFn: getRecentEnrollments,
  });
};

interface ChartData {
  name: string;
  value: number;
}

const getEnrollmentChartData = async (): Promise<ChartData[]> => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return dashboardAnalytics.enrollmentsByMonth.map((item) => ({
    name: item.month,
    value: item.count,
  }));
};

export const useEnrollmentChartData = () => {
  return useQuery({
    queryKey: ['dashboard', 'chart', 'enrollments'],
    queryFn: getEnrollmentChartData,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook for fetching users table data
 */
export const useUsersTable = () => {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: getUsersData,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook for fetching courses table data
 */
export const useCoursesTable = () => {
  return useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: getCoursesData,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook for fetching categories table data
 */
export const useCategoriesTable = () => {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: getCategoriesData,
    staleTime: 5 * 60 * 1000,
  });
};
