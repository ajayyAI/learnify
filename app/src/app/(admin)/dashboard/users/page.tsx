import { DASHBOARD_KEYS } from '@/constants/queries';
import { getAllUsers } from '@/services/user-admin-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { UsersContent } from './_components/users-content';

/**
 * Admin Users Page
 * Server component with prefetched data for optimal performance
 */
export default async function UsersPage({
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

  // Prefetch users data with authentication headers
  await queryClient.prefetchQuery({
    queryKey: DASHBOARD_KEYS.users.list({ skip, take: size }),
    queryFn: async () => {
      const response = await getAllUsers(skip, size, authHeaders);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch users');
      }
      return response.data;
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <UsersContent initialPage={page} initialSize={size} />
    </HydrationBoundary>
  );
}
