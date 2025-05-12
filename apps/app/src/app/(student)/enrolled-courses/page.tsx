import BackdropGradient from '@/components/global/backdrop-gradient';
import { ENROLLMENT_KEYS } from '@/constants/queries';
import { getMyEnrollments } from '@/services/enrollment-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { EnrolledCoursesList } from './_components/enrolled-courses-list';

/**
 * Enrolled Courses Page
 * Displays a list of courses the current user is enrolled in
 * Uses server-side data prefetching for optimal performance
 */
export default async function EnrolledCoursesPage() {
  // Prefetch enrollments data on the server
  const queryClient = getQueryClient();

  // Create a query key for my enrollments with status filter
  const params = { status: 'ACTIVE' };
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const myEnrollmentsQueryKey = [...ENROLLMENT_KEYS.lists(), 'my', params];

  // Prefetch with the standard query key
  await queryClient.prefetchQuery({
    queryKey: myEnrollmentsQueryKey,
    queryFn: async () => {
      const response = await getMyEnrollments(params, { cookie });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch enrollments');
      }

      return {
        enrollments: response.data.items,
        pagination: response.data.pagination,
      };
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <HydrationBoundary state={dehydratedState}>
        <EnrolledCoursesList />
      </HydrationBoundary>
    </>
  );
}
