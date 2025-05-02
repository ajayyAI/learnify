'use client';

import {
  useDashboardAnalytics,
  useEnrollmentChartData,
} from '@/hooks/dashboard';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { BookOpen, CreditCard, Ticket, Users } from 'lucide-react';
import {
  AnalyticsCard,
  EnrollmentChart,
  RecentEnrollments,
  RecentUsers,
} from './_components';

const DashboardPage = () => {
  const { data: analyticsResponse, isLoading: analyticsLoading } =
    useDashboardAnalytics();
  const { data: enrollmentChartData, isLoading: chartLoading } =
    useEnrollmentChartData();

  // Extract data from the API response
  const analyticsData = analyticsResponse?.data || {
    data: {
      activeUsers: { current: 0, previous: 0 },
      coursesCreated: { current: 0, previous: 0 },
      newEnrollments: { current: 0, previous: 0 },
      revenue: { current: 0, previous: 0 },
    },
    trends: {
      users: 0,
      courses: 0,
      enrollments: 0,
      revenue: 0,
    },
  };

  // Access the nested data structure
  const analytics = analyticsData.data;
  const trends = analyticsData.trends;

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6">
      <h1 className="mb-6 font-bold text-3xl">Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {analyticsLoading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </>
        ) : (
          <>
            <AnalyticsCard
              title="Active Users"
              icon={Users}
              value={analytics.activeUsers.current.toString()}
              subtitle="Last 30 days"
              trend={
                trends?.users
                  ? { value: trends.users, positive: trends.users > 0 }
                  : undefined
              }
            />
            <AnalyticsCard
              title="Published Courses"
              icon={BookOpen}
              value={analytics.coursesCreated.current.toString()}
              subtitle="This month"
              trend={
                trends?.courses
                  ? { value: trends.courses, positive: trends.courses > 0 }
                  : undefined
              }
            />
            <AnalyticsCard
              title="New Enrollments"
              icon={Ticket}
              value={analytics.newEnrollments.current.toString()}
              subtitle="This month"
              trend={
                trends?.enrollments
                  ? {
                      value: trends.enrollments,
                      positive: trends.enrollments > 0,
                    }
                  : undefined
              }
            />
            <AnalyticsCard
              title="Net Revenue"
              icon={CreditCard}
              value={`₹${analytics.revenue.current.toLocaleString()}`}
              subtitle="This month (after refunds)"
              trend={
                trends?.revenue
                  ? { value: trends.revenue, positive: trends.revenue > 0 }
                  : undefined
              }
            />
          </>
        )}
      </div>

      <div className="mt-8">
        {chartLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <EnrollmentChart
            data={enrollmentChartData || []}
            title="Monthly Performance"
            description="Enrollments and revenue trends by month"
          />
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentUsers />
        <RecentEnrollments />
      </div>
    </div>
  );
};

export default DashboardPage;
