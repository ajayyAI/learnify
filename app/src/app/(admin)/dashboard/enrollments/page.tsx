import { ENROLLMENT_KEYS } from '@/constants/queries';
import { getAllEnrollments } from '@/services/enrollment-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { EnrollmentsContent } from './_components/enrollments-content';

/**
 * Admin Enrollments Page
 * Server component with prefetched data for optimal performance
 */
export default async function EnrollmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; size?: string }>;
}) {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Parse pagination from URL
  const params = await searchParams;
  const page = params.page ? Number.parseInt(params.page, 10) : 1;
  const size = params.size ? Number.parseInt(params.size, 10) : 10;
  const skip = (page - 1) * size;

  // Prefetch enrollments data with authentication headers
  await queryClient.prefetchQuery({
    queryKey: ENROLLMENT_KEYS.list({ skip, take: size }),
    queryFn: async () => {
      const response = await getAllEnrollments(
        { skip, take: size },
        authHeaders
      );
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
    <HydrationBoundary state={dehydratedState}>
      <EnrollmentsContent initialPage={page} initialSize={size} />
    </HydrationBoundary>
  );
}
