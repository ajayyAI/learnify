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
  const { data: analyticsData, isLoading: analyticsLoading } =
    useDashboardAnalytics();
  const { data: enrollmentChartData, isLoading: chartLoading } =
    useEnrollmentChartData();

  const analytics = analyticsData?.data;
  const trends = analyticsData?.trends;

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
              value={analytics?.activeUsers.current.toString() || '0'}
              trend={trends?.users}
            />
            <AnalyticsCard
              title="Courses Created"
              icon={BookOpen}
              value={analytics?.coursesCreated.current.toString() || '0'}
              trend={trends?.courses}
            />
            <AnalyticsCard
              title="New Enrollments"
              icon={Ticket}
              value={analytics?.newEnrollments.current.toString() || '0'}
              trend={trends?.enrollments}
            />
            <AnalyticsCard
              title="Revenue"
              icon={CreditCard}
              value={
                `₹${(analytics?.revenue.current || 0).toLocaleString()}` || '₹0'
              }
              trend={trends?.revenue}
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
            title="Monthly Enrollments"
            description="Number of new enrollments per month"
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
