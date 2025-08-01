import { DashboardSkeleton } from '@/components/global/skeltons';
import { DASHBOARD_KEYS } from '@/constants/queries';
import {
  getDashboardAnalytics,
  getRecentEnrollments,
  getRecentUsers,
} from '@/services/dashboard-admin-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import { DashboardContent } from './_components/dashboard-content';

/**
 * Admin Dashboard Page
 * Displays comprehensive analytics and recent activity
 * Uses server-side data prefetching for optimal performance
 */
export default async function DashboardPage() {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Prefetch all dashboard data in parallel with authentication headers
  await Promise.all([
    // Analytics data
    queryClient.prefetchQuery({
      queryKey: DASHBOARD_KEYS.analytics(),
      queryFn: async () => {
        const response = await getDashboardAnalytics(authHeaders);
        if (!response.success || !response.data) {
          throw new Error(response.error ?? 'Failed to fetch analytics');
        }
        return response.data;
      },
    }),

    // Recent enrollments (5 items)
    queryClient.prefetchQuery({
      queryKey: DASHBOARD_KEYS.recentEnrollments(5),
      queryFn: async () => {
        const response = await getRecentEnrollments(5, authHeaders);
        if (!response.success || !response.data) {
          throw new Error(
            response.error ?? 'Failed to fetch recent enrollments'
          );
        }
        return response.data;
      },
    }),

    // Recent users (5 items)
    queryClient.prefetchQuery({
      queryKey: DASHBOARD_KEYS.recentUsers(5),
      queryFn: async () => {
        const response = await getRecentUsers(5, authHeaders);
        if (!response.success || !response.data) {
          throw new Error(response.error ?? 'Failed to fetch recent users');
        }
        return response.data;
      },
    }),
  ]);

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </HydrationBoundary>
  );
}
