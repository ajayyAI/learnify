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

/**
 * Enhanced chart data for enrollment and revenue analytics
 */
export interface EnhancedChartData {
  name: string;
  enrollments: number;
  revenue: number;
}

/**
 * Recent enrollment data structure
 */
export interface RecentEnrollment {
  id: string;
  status: string;
  progressPercentage: number;
  enrolledAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  course: {
    id: string;
    title: string;
    slug: string;
  };
  payment: {
    amount: number;
    status: string;
    completedAt: string | null;
  } | null;
}

/**
 * Recent user data structure
 */
export interface RecentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean | null;
  createdAt: string;
  enrollmentCount: number;
  coursesCreated: number;
  lastEnrollment: string | null;
}
