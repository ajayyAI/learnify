'use client';

import { DashboardSkeleton } from '@/components/global/skeltons';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useDashboardAnalytics,
  useEnrollmentChartData,
  useRecentEnrollments,
  useRecentUsers,
} from '@/hooks/dashboard';
import { BookOpen, CreditCard, Ticket, Users } from 'lucide-react';
import {
  AnalyticsCard,
  EnrollmentChart,
  RecentEnrollments,
  RecentUsers,
} from './index';

// biome-ignore  lint/complexity/noExcessiveCognitiveComplexity:no
export const DashboardContent = () => {
  const { data: analyticsData, isLoading: analyticsLoading } =
    useDashboardAnalytics();
  const { data: enrollmentChartData, isLoading: chartLoading } =
    useEnrollmentChartData();
  const { isLoading: usersLoading } = useRecentUsers();
  const { isLoading: enrollmentsLoading } = useRecentEnrollments();

  // Show full skeleton when all data is loading initially
  const isInitialLoading =
    analyticsLoading && chartLoading && usersLoading && enrollmentsLoading;

  // Show full skeleton when all data is loading initially
  if (isInitialLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex flex-1 flex-col space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl tracking-tight">Dashboard</h1>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {analyticsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))
        ) : (
          <>
            <AnalyticsCard
              title="Active Users"
              icon={Users}
              value={analyticsData?.data.activeUsers.current.toString() || '0'}
              subtitle="Last 30 days"
              trend={
                analyticsData?.trends?.users
                  ? {
                      value: analyticsData.trends.users,
                      positive: analyticsData.trends.users > 0,
                    }
                  : undefined
              }
            />
            <AnalyticsCard
              title="Published Courses"
              icon={BookOpen}
              value={
                analyticsData?.data.coursesCreated.current.toString() || '0'
              }
              subtitle="This month"
              trend={
                analyticsData?.trends?.courses
                  ? {
                      value: analyticsData.trends.courses,
                      positive: analyticsData.trends.courses > 0,
                    }
                  : undefined
              }
            />
            <AnalyticsCard
              title="New Enrollments"
              icon={Ticket}
              value={
                analyticsData?.data.newEnrollments.current.toString() || '0'
              }
              subtitle="This month"
              trend={
                analyticsData?.trends?.enrollments
                  ? {
                      value: analyticsData.trends.enrollments,
                      positive: analyticsData.trends.enrollments > 0,
                    }
                  : undefined
              }
            />
            <AnalyticsCard
              title="Net Revenue"
              icon={CreditCard}
              value={`₹${(analyticsData?.data.revenue.current || 0).toLocaleString()}`}
              subtitle="This month (after refunds)"
              trend={
                analyticsData?.trends?.revenue
                  ? {
                      value: analyticsData.trends.revenue,
                      positive: analyticsData.trends.revenue > 0,
                    }
                  : undefined
              }
            />
          </>
        )}
      </div>

      {/* Chart Section */}
      <div className="space-y-4">
        {chartLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : (
          <EnrollmentChart
            data={enrollmentChartData || []}
            title="Monthly Performance"
            description="Enrollments and revenue trends over time"
          />
        )}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentUsers />
        <RecentEnrollments />
      </div>
    </div>
  );
};
