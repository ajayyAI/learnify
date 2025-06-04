/**
 * Dashboard analytics data structure
 */
export interface DashboardAnalytics {
  activeUsers: {
    current: number;
    previous: number;
  };
  coursesCreated: {
    current: number;
    previous: number;
  };
  newEnrollments: {
    current: number;
    previous: number;
  };
  revenue: {
    current: number;
    previous: number;
  };
}

/**
 * Dashboard analytics response with trends
 */
export interface DashboardAnalyticsResponse {
  data: DashboardAnalytics;
  trends: {
    users: number;
    courses: number;
    enrollments: number;
    revenue: number;
  };
}

/**
 * Chart data point structure
 */
export interface ChartData {
  name: string;
  value: number;
}
